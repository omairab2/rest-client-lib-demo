import type {
  ApiResponse,
  HttpClientConfig,
  HttpHeaders,
  HttpMethod,
  HttpTransport,
  RequestConfig,
  RequestState,
} from "./types";
import { FetchHttpTransport } from "./FetchHttpTransport";
import { HttpError } from "./HttpError";

/**
 * Cliente HTTP configurable y agnóstico de framework. Ofrece operaciones REST
 * tipadas (`get`/`post`/`put`/`delete`), normaliza los errores como `HttpError`
 * y delega el envío real de cada petición a un `HttpTransport` intercambiable.
 */
export class HttpClient {
  private readonly baseURL: string;
  private headers: HttpHeaders;
  private readonly timeoutMs?: number;
  private readonly transport: HttpTransport;

  /**
   * @param config - URL base, encabezados por defecto y timeout del cliente.
   * @param transport - Transporte a usar en vez de `FetchHttpTransport`, por ejemplo en pruebas.
   */
  constructor(config: HttpClientConfig, transport?: HttpTransport) {
    this.baseURL = config.baseURL.replace(/\/$/, "");
    // Los transportes inyectados siguen recibiendo Content-Type JSON, como en 1.0.0.
    // FetchHttpTransport lo agrega por su cuenta y solo cuando hay body.
    this.headers = transport
      ? { "Content-Type": "application/json", ...config.headers }
      : { ...config.headers };
    this.timeoutMs = config.timeoutMs;
    this.transport = transport ?? new FetchHttpTransport();
  }

  /** Agrega o reemplaza un encabezado por defecto, enviado en toda petición futura. */
  setHeader(key: string, value: string): void {
    this.headers = { ...this.headers, [key]: value };
  }

  /** Quita un encabezado por defecto. No falla si no existía. */
  removeHeader(key: string): void {
    const { [key]: _removed, ...rest } = this.headers;
    this.headers = rest;
  }

  /**
   * Petición `GET` tipada.
   * @param path - Ruta relativa a `baseURL`, por ejemplo `"/accounts/1"`.
   * @throws {HttpError} Si la respuesta no es exitosa, hay timeout, se cancela o falla la red.
   */
  get<T>(path: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>("GET", path, undefined, config);
  }

  /**
   * Petición `POST` tipada. El `body` se serializa como JSON.
   * @throws {HttpError} Si la respuesta no es exitosa, hay timeout, se cancela o falla la red.
   */
  post<T>(path: string, body?: unknown, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>("POST", path, body, config);
  }

  /**
   * Petición `PUT` tipada. El `body` se serializa como JSON.
   * @throws {HttpError} Si la respuesta no es exitosa, hay timeout, se cancela o falla la red.
   */
  put<T>(path: string, body?: unknown, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>("PUT", path, body, config);
  }

  /**
   * Petición `DELETE` tipada.
   * @throws {HttpError} Si la respuesta no es exitosa, hay timeout, se cancela o falla la red.
   */
  delete<T>(path: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>("DELETE", path, undefined, config);
  }

  private async executeRequest<T>(
    method: HttpMethod,
    path: string,
    body: unknown,
    config?: RequestConfig
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${path.startsWith("/") ? path : `/${path}`}`;
    const headers = { ...this.headers, ...config?.headers };

    const timeout = config?.timeoutMs ?? this.timeoutMs;
    const { signal, timedOut, cleanup } = withTimeout(timeout, config?.signal);

    try {
      return await this.transport.request<T>(method, url, { headers, body, signal });
    } catch (error) {
      if (error instanceof HttpError && error.kind === "aborted" && timedOut()) {
        throw new HttpError(
          `La petición superó el tiempo límite de ${timeout} ms`,
          0,
          error.body,
          error.cause,
          "timeout"
        );
      }
      throw error;
    } finally {
      cleanup();
    }
  }
}

// Usa AbortController para no requerir AbortSignal.any ni AbortSignal.timeout.
function withTimeout(
  timeoutMs: number | undefined,
  externalSignal?: AbortSignal
): { signal: AbortSignal | undefined; timedOut: () => boolean; cleanup: () => void } {
  if (!timeoutMs) {
    return { signal: externalSignal, timedOut: () => false, cleanup: () => {} };
  }

  const controller = new AbortController();
  let expired = false;
  const abort = () => controller.abort();
  const timer = setTimeout(() => {
    if (controller.signal.aborted) return;
    expired = true;
    abort();
  }, timeoutMs);

  if (externalSignal?.aborted) abort();
  else externalSignal?.addEventListener("abort", abort);

  return {
    signal: controller.signal,
    timedOut: () => expired,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", abort);
    },
  };
}

/**
 * Ejecuta una petición y notifica sus estados de carga, sin acoplarse a
 * ningún framework. Llama a `onStateChange` primero con `loading: true`, y
 * luego una vez más con el resultado o el error.
 *
 * @param request - Función que dispara la petición (ej. `() => client.get("/accounts")`).
 * @param onStateChange - Callback invocado en cada cambio de estado.
 */
export async function runRequest<T>(
  request: () => Promise<ApiResponse<T>>,
  onStateChange: (state: RequestState<T>) => void
): Promise<void> {
  onStateChange({ data: null, loading: true, error: null });
  try {
    const response = await request();
    onStateChange({ data: response.data, loading: false, error: null });
  } catch (error) {
    onStateChange({ data: null, loading: false, error });
  }
}

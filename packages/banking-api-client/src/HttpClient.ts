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

/**
 * Cliente HTTP configurable y agnóstico de framework.
 *
 * No conoce ningún dominio de negocio (cuentas, movimientos, etc.) — solo
 * estandariza cómo se configuran endpoints/headers, cómo se normalizan los
 * errores, y cómo se exponen los estados de carga de una petición.
 *
 * Cada consumidor instancia su propio HttpClient con su baseURL y define
 * sus propios tipos de dominio sobre los métodos genéricos get/post/put/delete.
 */
export class HttpClient {
  private readonly baseURL: string;
  private headers: HttpHeaders;
  private readonly timeoutMs?: number;
  private readonly transport: HttpTransport;

  constructor(config: HttpClientConfig, transport?: HttpTransport) {
    this.baseURL = config.baseURL.replace(/\/$/, "");
    this.headers = transport
      ? { "Content-Type": "application/json", ...config.headers }
      : { ...config.headers };
    this.timeoutMs = config.timeoutMs;
    this.transport = transport ?? new FetchHttpTransport();
  }

  /** Setea o reemplaza un header por defecto para todas las peticiones futuras (ej: Authorization tras login). */
  setHeader(key: string, value: string): void {
    this.headers = { ...this.headers, [key]: value };
  }

  /** Elimina un header por defecto (ej: Authorization tras logout). */
  removeHeader(key: string): void {
    const { [key]: _removed, ...rest } = this.headers;
    this.headers = rest;
  }

  get<T>(path: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>("GET", path, undefined, config);
  }

  post<T>(path: string, body?: unknown, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>("POST", path, body, config);
  }

  put<T>(path: string, body?: unknown, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>("PUT", path, body, config);
  }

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
    const { signal, cleanup } = withTimeout(timeout, config?.signal);

    try {
      return await this.transport.request<T>(method, url, { headers, body, signal });
    } finally {
      cleanup();
    }
  }
}

/**
 * Combina un AbortSignal externo (si lo hay) con un timeout opcional,
 * de forma que cualquiera de los dos pueda cancelar la petición.
 * Usa solo AbortController para no depender de AbortSignal.any/timeout.
 */
function withTimeout(
  timeoutMs: number | undefined,
  externalSignal?: AbortSignal
): { signal: AbortSignal | undefined; cleanup: () => void } {
  if (!timeoutMs) {
    return { signal: externalSignal, cleanup: () => {} };
  }

  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);

  if (externalSignal?.aborted) abort();
  else externalSignal?.addEventListener("abort", abort);

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", abort);
    },
  };
}

/**
 * Helper reutilizable para manejar el patrón {data, loading, error} sin
 * depender de ningún framework. Los adaptadores de UI (React, Angular, etc.)
 * pueden envolver esto en un hook/signal, pero la lógica vive acá, una sola vez.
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

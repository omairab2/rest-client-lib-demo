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

export class HttpClient {
  private readonly baseURL: string;
  private headers: HttpHeaders;
  private readonly timeoutMs?: number;
  private readonly transport: HttpTransport;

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

  setHeader(key: string, value: string): void {
    this.headers = { ...this.headers, [key]: value };
  }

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

/** Emite un estado de carga y luego uno de éxito o error. */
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

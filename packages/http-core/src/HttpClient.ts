import type {
  ApiResponse,
  HttpClientConfig,
  HttpHeaders,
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

  constructor(config: HttpClientConfig, transport: HttpTransport = new FetchHttpTransport()) {
    this.baseURL = config.baseURL.replace(/\/$/, "");
    this.headers = { "Content-Type": "application/json", ...config.headers };
    this.timeoutMs = config.timeoutMs;
    this.transport = transport;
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
    method: "GET" | "POST" | "PUT" | "DELETE",
    path: string,
    body: unknown,
    config?: RequestConfig
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${path.startsWith("/") ? path : `/${path}`}`;
    const headers = { ...this.headers, ...config?.headers };

    const timeout = config?.timeoutMs ?? this.timeoutMs;
    const { signal, cancelTimeout } = withTimeout(timeout, config?.signal);

    try {
      return await this.transport.request<T>(method, url, { headers, body, signal });
    } finally {
      cancelTimeout();
    }
  }
}

/**
 * Combina un AbortSignal externo (si lo hay) con un timeout opcional,
 * de forma que cualquiera de los dos pueda cancelar la petición.
 */
function withTimeout(
  timeoutMs: number | undefined,
  externalSignal?: AbortSignal
): { signal: AbortSignal | undefined; cancelTimeout: () => void } {
  if (!timeoutMs) {
    return { signal: externalSignal, cancelTimeout: () => {} };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  externalSignal?.addEventListener("abort", () => controller.abort());

  return {
    signal: controller.signal,
    cancelTimeout: () => clearTimeout(timer),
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

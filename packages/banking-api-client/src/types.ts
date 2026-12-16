export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

export type HttpHeaders = Record<string, string>;

export interface HttpClientConfig {
  baseURL: string;
  headers?: HttpHeaders;
  timeoutMs?: number;
}

export interface RequestConfig {
  headers?: HttpHeaders;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface ApiResponse<T> {
  data: T;
  status: number;
  headers: HttpHeaders;
}

export interface HttpTransport {
  request<T>(
    method: HttpMethod,
    url: string,
    options: {
      headers: HttpHeaders;
      body?: unknown;
      signal?: AbortSignal;
    }
  ): Promise<ApiResponse<T>>;
}

export interface RequestState<T> {
  data: T | null;
  loading: boolean;
  error: unknown;
}

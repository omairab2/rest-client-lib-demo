/**
 * Métodos aceptados por el transporte HTTP.
 */
export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

/**
 * Cabeceras HTTP como mapa simple clave-valor.
 */
export type HttpHeaders = Record<string, string>;

/**
 * Configuración usada al instanciar un HttpClient.
 * baseURL y headers se aplican a todas las peticiones salvo que se sobreescriban por request.
 */
export interface HttpClientConfig {
  baseURL: string;
  headers?: HttpHeaders;
  timeoutMs?: number;
}

/**
 * Configuración opcional por request individual.
 * Los headers aquí se combinan (y pueden sobreescribir) los headers por defecto del cliente.
 */
export interface RequestConfig {
  headers?: HttpHeaders;
  signal?: AbortSignal;
  timeoutMs?: number;
}

/**
 * Respuesta normalizada que retorna el cliente para cualquier petición exitosa.
 */
export interface ApiResponse<T> {
  data: T;
  status: number;
  headers: HttpHeaders;
}

/**
 * Abstracción mínima de transporte HTTP. La implementación por defecto usa `fetch`,
 * pero puede sustituirse (por ejemplo en tests) por cualquier objeto que cumpla este contrato.
 */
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

/**
 * Estado de una petición en curso, útil para UIs que necesitan reflejar
 * loading / error / data sin reimplementar esa lógica en cada consumidor.
 */
export interface RequestState<T> {
  data: T | null;
  loading: boolean;
  error: unknown;
}

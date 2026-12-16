/** Verbo HTTP soportado por `HttpClient`. */
export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

/** Mapa de encabezados HTTP, nombre de header a valor. */
export type HttpHeaders = Record<string, string>;

/** Configuración del `HttpClient`, aplicada a todas sus peticiones. */
export interface HttpClientConfig {
  /** URL base a la que se concatena cada `path` (ej. `"https://api.example.com"`). */
  baseURL: string;
  /** Encabezados enviados en toda petición, salvo que `RequestConfig` los sobrescriba. */
  headers?: HttpHeaders;
  /** Tiempo límite en milisegundos antes de cancelar la petición con `HttpError` de `kind: "timeout"`. */
  timeoutMs?: number;
}

/** Opciones de una petición individual; se combinan con la configuración del `HttpClient`. */
export interface RequestConfig {
  /** Encabezados adicionales o que sobrescriben los del cliente, solo para esta petición. */
  headers?: HttpHeaders;
  /** Señal externa para cancelar la petición, por ejemplo al desmontar un componente. */
  signal?: AbortSignal;
  /** Tiempo límite en milisegundos, solo para esta petición. Sobrescribe el del cliente. */
  timeoutMs?: number;
}

/** Respuesta exitosa de una petición, con el cuerpo ya parseado. */
export interface ApiResponse<T> {
  /** Cuerpo de la respuesta. `undefined` si la respuesta no tenía cuerpo (ej. `204`). */
  data: T;
  /** Código de estado HTTP de la respuesta. */
  status: number;
  /** Encabezados de la respuesta. */
  headers: HttpHeaders;
}

/**
 * Contrato que ejecuta realmente una petición HTTP. `HttpClient` depende de esta
 * interfaz, no de `fetch` directamente, para poder inyectar un transporte propio
 * en pruebas o para cambiar la implementación sin afectar la API pública.
 */
export interface HttpTransport {
  /** Envía la petición y devuelve la respuesta, o lanza `HttpError` si falla. */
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

/** Estado de una petición en curso, usado por `runRequest`. */
export interface RequestState<T> {
  /** Datos de la respuesta exitosa, o `null` mientras carga o si falló. */
  data: T | null;
  /** `true` mientras la petición está en curso. */
  loading: boolean;
  /** Error capturado, o `null` si no hubo ninguno. */
  error: unknown;
}

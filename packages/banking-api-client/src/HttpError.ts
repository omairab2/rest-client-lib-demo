/** Origen del fallo: respuesta HTTP no exitosa, red, tiempo límite o cancelación del consumidor. */
export type HttpErrorKind = "http" | "network" | "timeout" | "aborted";

/**
 * Error normalizado que lanza `HttpClient` ante cualquier fallo: una respuesta
 * HTTP no exitosa, un problema de red, un timeout o una cancelación. Los
 * consumidores pueden identificarlo con `error instanceof HttpError` y decidir
 * el mensaje y la recuperación según `kind` y `statusCode`.
 */
export class HttpError extends Error {
  /** Código HTTP de la respuesta, o `0` si no se recibió una. */
  public readonly statusCode: number;
  /** Cuerpo de la respuesta de error, si el servidor envió uno. */
  public readonly body: unknown;
  /** Error original que causó este `HttpError`, si lo hubo. */
  public readonly cause?: unknown;
  /** Clasifica el fallo: `"http"`, `"network"`, `"timeout"` o `"aborted"`. */
  public readonly kind: HttpErrorKind;

  /**
   * @param message - Mensaje legible del error.
   * @param statusCode - Código HTTP, o `0` si no hubo respuesta del servidor.
   * @param body - Cuerpo de la respuesta de error, si existe.
   * @param cause - Error original (red, `AbortError`, etc.) que causó este fallo.
   * @param kind - Clasificación del fallo. Por defecto, `"http"` si `statusCode > 0`, si no `"network"`.
   */
  constructor(
    message: string,
    statusCode: number,
    body?: unknown,
    cause?: unknown,
    kind: HttpErrorKind = statusCode > 0 ? "http" : "network"
  ) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.body = body;
    this.cause = cause;
    this.kind = kind;
  }

  /** `true` si el servidor respondió (aunque con un código no exitoso), `false` si el fallo fue de red, timeout o cancelación. */
  get isApiError(): boolean {
    return this.statusCode > 0;
  }
}

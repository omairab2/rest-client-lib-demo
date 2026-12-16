/**
 * Error normalizado para cualquier falla de red o de API.
 * Todos los errores que atraviesan HttpClient se envuelven en esta clase,
 * de forma que los consumidores siempre manejan un único tipo de error,
 * sin importar si la falla fue de red, timeout, o una respuesta HTTP no exitosa.
 */
export class HttpError extends Error {
  /** Código de estado HTTP, si la petición llegó a completarse (ej: 404, 500). `0` si fue un error de red/timeout. */
  public readonly statusCode: number;
  /** Cuerpo de la respuesta de error, si el servidor devolvió uno. */
  public readonly body: unknown;
  /** Error original capturado (de red, de parseo, etc.), útil para debugging. */
  public readonly cause?: unknown;

  constructor(message: string, statusCode: number, body?: unknown, cause?: unknown) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.body = body;
    this.cause = cause;
  }

  /** True si el error corresponde a una respuesta HTTP (4xx/5xx) en vez de un fallo de red/timeout. */
  get isApiError(): boolean {
    return this.statusCode > 0;
  }
}

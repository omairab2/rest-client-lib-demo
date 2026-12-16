/** Origen del fallo: respuesta HTTP no exitosa, red, tiempo límite o cancelación del consumidor. */
export type HttpErrorKind = "http" | "network" | "timeout" | "aborted";

export class HttpError extends Error {
  /** Código HTTP de la respuesta, o `0` si no se recibió una. */
  public readonly statusCode: number;
  public readonly body: unknown;
  public readonly cause?: unknown;
  public readonly kind: HttpErrorKind;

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

  get isApiError(): boolean {
    return this.statusCode > 0;
  }
}

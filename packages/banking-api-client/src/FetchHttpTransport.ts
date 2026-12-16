import type { ApiResponse, HttpHeaders, HttpMethod, HttpTransport } from "./types";
import { HttpError } from "./HttpError";

/**
 * Transporte por defecto de `HttpClient`, basado en `fetch` nativo. Serializa
 * el `body` como JSON, parsea la respuesta y normaliza cualquier fallo como
 * `HttpError`.
 */
export class FetchHttpTransport implements HttpTransport {
  async request<T>(
    method: HttpMethod,
    url: string,
    options: { headers: HttpHeaders; body?: unknown; signal?: AbortSignal }
  ): Promise<ApiResponse<T>> {
    let response: Response;
    const hasBody = options.body !== undefined;
    // Sin body no se envía Content-Type, para evitar una consulta CORS previa innecesaria.
    const headers =
      hasBody && !hasHeader(options.headers, "content-type")
        ? { "Content-Type": "application/json", ...options.headers }
        : options.headers;

    try {
      response = await fetch(url, {
        method,
        headers,
        body: hasBody ? JSON.stringify(options.body) : undefined,
        signal: options.signal,
      });
    } catch (cause) {
      throw requestFailure(cause, options.signal);
    }

    const responseHeaders: HttpHeaders = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    let rawBody: string;
    try {
      rawBody = await response.text();
    } catch (cause) {
      throw requestFailure(cause, options.signal);
    }
    const parsedBody = rawBody ? safeJsonParse(rawBody) : undefined;

    if (!response.ok) {
      throw new HttpError(
        `La petición falló con estado ${response.status}`,
        response.status,
        parsedBody
      );
    }

    return {
      data: parsedBody as T,
      status: response.status,
      headers: responseHeaders,
    };
  }
}

function requestFailure(cause: unknown, signal?: AbortSignal): HttpError {
  return signal?.aborted
    ? new HttpError("La petición fue cancelada", 0, undefined, cause, "aborted")
    : new HttpError("No se pudo conectar con el servidor", 0, undefined, cause, "network");
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function hasHeader(headers: HttpHeaders, name: string): boolean {
  return Object.keys(headers).some((key) => key.toLowerCase() === name);
}

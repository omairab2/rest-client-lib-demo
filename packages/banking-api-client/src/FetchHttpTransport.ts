import type { ApiResponse, HttpHeaders, HttpMethod, HttpTransport } from "./types";
import { HttpError } from "./HttpError";

/**
 * Implementación por defecto de HttpTransport usando la API `fetch` nativa.
 * Normaliza cualquier error (de red, timeout, o respuesta no-2xx) a HttpError,
 * de forma que el HttpClient y los consumidores solo necesitan manejar un tipo de error.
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
      // Error de red, CORS, o abort/timeout: no hay respuesta HTTP.
      throw new HttpError("Network error: no se pudo completar la petición", 0, undefined, cause);
    }

    const responseHeaders: HttpHeaders = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    const rawBody = await response.text();
    const parsedBody = rawBody ? safeJsonParse(rawBody) : undefined;

    if (!response.ok) {
      throw new HttpError(
        `Request failed with status ${response.status}`,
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

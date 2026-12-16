import { describe, expect, it, vi } from "vitest";
import { HttpClient } from "../src/HttpClient";
import { HttpError } from "../src/HttpError";
import type { ApiResponse, HttpTransport } from "../src/types";

/**
 * Transporte de prueba que no hace llamadas de red reales.
 * Permite verificar el comportamiento del HttpClient de forma aislada y determinística.
 */
function createMockTransport(
  implementation: HttpTransport["request"]
): HttpTransport {
  return { request: vi.fn(implementation) };
}

describe("HttpClient", () => {
  it("hace un GET y retorna los datos tipados", async () => {
    const transport = createMockTransport(async () => ({
      data: { id: 1, name: "Cuenta Ahorros" },
      status: 200,
      headers: {},
    }));
    const client = new HttpClient({ baseURL: "https://api.test" }, transport);

    const response = await client.get<{ id: number; name: string }>("/accounts/1");

    expect(response.data).toEqual({ id: 1, name: "Cuenta Ahorros" });
    expect(transport.request).toHaveBeenCalledWith("GET", "https://api.test/accounts/1", expect.anything());
  });

  it("hace un POST enviando el body correcto", async () => {
    const transport = createMockTransport(async (_method, _url, options) => ({
      data: options.body,
      status: 201,
      headers: {},
    }));
    const client = new HttpClient({ baseURL: "https://api.test" }, transport);

    const payload = { title: "Depósito", amount: 100 };
    const response = await client.post<typeof payload>("/movements", payload);

    expect(response.data).toEqual(payload);
    expect(response.status).toBe(201);
  });

  it("hace PUT y DELETE delegando correctamente al transporte", async () => {
    const calls: string[] = [];
    const transport = createMockTransport(async (method) => {
      calls.push(method);
      return { data: null, status: 204, headers: {} };
    });
    const client = new HttpClient({ baseURL: "https://api.test" }, transport);

    await client.put("/accounts/1", { name: "Nueva" });
    await client.delete("/accounts/1");

    expect(calls).toEqual(["PUT", "DELETE"]);
  });

  it("combina headers por defecto con headers de la request sin perder los del cliente", async () => {
    let capturedHeaders: Record<string, string> = {};
    const transport = createMockTransport(async (_method, _url, options) => {
      capturedHeaders = options.headers;
      return { data: null, status: 200, headers: {} };
    });
    const client = new HttpClient(
      { baseURL: "https://api.test", headers: { "X-App": "accounts" } },
      transport
    );

    await client.get("/ping", { headers: { "X-Trace-Id": "abc-123" } });

    expect(capturedHeaders).toMatchObject({
      "Content-Type": "application/json",
      "X-App": "accounts",
      "X-Trace-Id": "abc-123",
    });
  });

  it("setHeader agrega/actualiza un header por defecto para futuras requests (ej: Authorization)", async () => {
    let capturedHeaders: Record<string, string> = {};
    const transport = createMockTransport(async (_method, _url, options) => {
      capturedHeaders = options.headers;
      return { data: null, status: 200, headers: {} };
    });
    const client = new HttpClient({ baseURL: "https://api.test" }, transport);

    client.setHeader("Authorization", "Bearer token-123");
    await client.get("/accounts");

    expect(capturedHeaders.Authorization).toBe("Bearer token-123");
  });

  it("removeHeader elimina un header por defecto previamente seteado", async () => {
    let capturedHeaders: Record<string, string> = {};
    const transport = createMockTransport(async (_method, _url, options) => {
      capturedHeaders = options.headers;
      return { data: null, status: 200, headers: {} };
    });
    const client = new HttpClient({ baseURL: "https://api.test" }, transport);

    client.setHeader("Authorization", "Bearer token-123");
    client.removeHeader("Authorization");
    await client.get("/accounts");

    expect(capturedHeaders.Authorization).toBeUndefined();
  });

  it("propaga HttpError cuando el transporte lanza un error normalizado", async () => {
    const transport = createMockTransport(async () => {
      throw new HttpError("Request failed with status 404", 404, { message: "Not found" });
    });
    const client = new HttpClient({ baseURL: "https://api.test" }, transport);

    await expect(client.get("/accounts/999")).rejects.toMatchObject({
      statusCode: 404,
      name: "HttpError",
    });
  });

  it("normaliza la ruta sin importar si el path empieza con '/' o no", async () => {
    const urlsCalled: string[] = [];
    const transport = createMockTransport(async (_method, url) => {
      urlsCalled.push(url);
      return { data: null, status: 200, headers: {} };
    });
    const client = new HttpClient({ baseURL: "https://api.test/" }, transport);

    await client.get("/accounts");
    await client.get("movements");

    expect(urlsCalled).toEqual(["https://api.test/accounts", "https://api.test/movements"]);
  });

  it("cancela por timeout y respeta una señal que ya estaba cancelada", async () => {
    const transport = createMockTransport((_method, _url, { signal }) => new Promise((resolve, reject) => {
      if (signal?.aborted) return resolve({ data: "cancelada", status: 200, headers: {} });
      signal?.addEventListener("abort", () => reject(new Error("timeout")));
    }));
    const client = new HttpClient({ baseURL: "https://api.test", timeoutMs: 20 }, transport);
    const cancelled = new AbortController();
    cancelled.abort();

    await expect(client.get("/lenta")).rejects.toThrow("timeout");
    expect((await client.get("/lenta", { signal: cancelled.signal })).data).toBe("cancelada");
  });
});

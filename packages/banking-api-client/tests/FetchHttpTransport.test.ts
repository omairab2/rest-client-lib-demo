import { afterEach, describe, expect, it, vi } from "vitest";
import { FetchHttpTransport } from "../src/FetchHttpTransport";
import { HttpError } from "../src/HttpError";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch(implementation: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>) {
  const fetchMock = vi.fn(implementation);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("FetchHttpTransport", () => {
  it("envía Content-Type JSON solo cuando hay body y respeta uno definido por el consumidor", async () => {
    const fetchMock = stubFetch(async () => new Response("{}", { status: 200 }));
    const transport = new FetchHttpTransport();

    await transport.request("GET", "https://api.test/items", { headers: {} });
    await transport.request("POST", "https://api.test/items", { headers: {}, body: { id: 1 } });
    await transport.request("PUT", "https://api.test/items/1", {
      headers: { "content-type": "application/merge-patch+json" },
      body: { id: 1 },
    });

    expect(fetchMock.mock.calls[0][1]?.headers).toEqual({});
    expect(fetchMock.mock.calls[1][1]?.headers).toEqual({ "Content-Type": "application/json" });
    expect(fetchMock.mock.calls[2][1]?.headers).toEqual({ "content-type": "application/merge-patch+json" });
  });

  it("convierte una respuesta no exitosa en HttpError con su código y body", async () => {
    stubFetch(async () => new Response(JSON.stringify({ message: "No existe" }), { status: 404 }));

    await expect(new FetchHttpTransport().request("GET", "https://api.test/items/9", { headers: {} }))
      .rejects.toMatchObject({ name: "HttpError", statusCode: 404, body: { message: "No existe" } });
  });

  it("convierte un fallo de red en HttpError con statusCode 0 y conserva la causa", async () => {
    const cause = new TypeError("Failed to fetch");
    stubFetch(async () => { throw cause; });

    const error = await new FetchHttpTransport()
      .request("GET", "https://api.test/items", { headers: {} })
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ statusCode: 0, kind: "network", isApiError: false, cause });
  });
});

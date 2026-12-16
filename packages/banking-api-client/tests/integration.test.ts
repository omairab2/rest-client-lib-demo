import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { HttpClient } from "../src/HttpClient";
import { HttpError } from "../src/HttpError";

async function readBody(request: IncomingMessage): Promise<string> {
  let body = "";
  for await (const chunk of request) body += chunk;
  return body;
}

function listen(server: Server): Promise<string> {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`));
  });
}

const server = createServer(async (request, response) => {
  const send = (status: number, body?: unknown) => {
    response.writeHead(status, body === undefined ? {} : { "Content-Type": "application/json" });
    response.end(body === undefined ? undefined : JSON.stringify(body));
  };

  switch (`${request.method} ${request.url}`) {
    case "GET /accounts":
      return send(200, [{ id: 1, name: "Cuenta de ahorros" }]);
    case "POST /movements":
      return send(201, {
        received: JSON.parse(await readBody(request)),
        contentType: request.headers["content-type"],
      });
    case "DELETE /movements/1":
      return send(204);
    case "GET /unavailable":
      return send(503, { message: "Servicio no disponible" });
    case "GET /slow":
      setTimeout(() => send(200, { late: true }), 500);
      return;
    default:
      return send(404, { message: "No existe" });
  }
});

let client: HttpClient;
let baseURL: string;

beforeAll(async () => {
  baseURL = await listen(server);
  client = new HttpClient({ baseURL });
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

describe("HttpClient con FetchHttpTransport contra un servidor HTTP local", () => {
  it("GET devuelve los datos, el código y los encabezados de la respuesta", async () => {
    const response = await client.get<Array<{ id: number; name: string }>>("/accounts");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toBe("application/json");
    expect(response.data).toEqual([{ id: 1, name: "Cuenta de ahorros" }]);
  });

  it("POST envía el body como JSON con su Content-Type", async () => {
    const response = await client.post<{ received: unknown; contentType: string }>("/movements", { amount: 100 });

    expect(response.status).toBe(201);
    expect(response.data).toEqual({ received: { amount: 100 }, contentType: "application/json" });
  });

  it("204 sin cuerpo devuelve data undefined", async () => {
    const response = await client.delete<void>("/movements/1");

    expect(response.status).toBe(204);
    expect(response.data).toBeUndefined();
  });

  it.each([
    ["/missing", 404, { message: "No existe" }],
    ["/unavailable", 503, { message: "Servicio no disponible" }],
  ])("una respuesta %s no exitosa lanza HttpError de tipo http", async (path, statusCode, body) => {
    await expect(client.get(path)).rejects.toMatchObject({ name: "HttpError", kind: "http", statusCode, body });
  });

  it("distingue un timeout de una cancelación del consumidor", async () => {
    const controller = new AbortController();
    const cancelled = client.get("/slow", { signal: controller.signal, timeoutMs: 2000 });
    controller.abort();

    await expect(cancelled).rejects.toMatchObject({ kind: "aborted", statusCode: 0 });
    await expect(client.get("/slow", { timeoutMs: 50 })).rejects.toMatchObject({ kind: "timeout", statusCode: 0 });
  });

  it("un servidor inaccesible lanza HttpError de tipo network", async () => {
    const closed = createServer();
    const closedURL = await listen(closed);
    await new Promise((resolve) => closed.close(resolve));

    const error = await new HttpClient({ baseURL: closedURL }).get("/accounts").catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ kind: "network", statusCode: 0 });
  });
});

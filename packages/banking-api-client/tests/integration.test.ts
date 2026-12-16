import { describe, expect, it } from "vitest";
import { HttpClient } from "../src/HttpClient";
import { HttpError } from "../src/HttpError";

/**
 * Pruebas de integración: usan la implementación real de FetchHttpTransport
 * contra una API pública (JSONPlaceholder), sin mocks, para validar que la
 * librería funciona end-to-end contra un servidor HTTP real.
 */
describe("HttpClient (integración con JSONPlaceholder)", () => {
  const client = new HttpClient({ baseURL: "https://jsonplaceholder.typicode.com" });

  it("GET /users retorna una lista tipada de usuarios", async () => {
    const response = await client.get<Array<{ id: number; name: string }>>("/users");

    expect(response.status).toBe(200);
    expect(Array.isArray(response.data)).toBe(true);
    expect(response.data.length).toBeGreaterThan(0);
    expect(response.data[0]).toHaveProperty("id");
    expect(response.data[0]).toHaveProperty("name");
  });

  it("GET /posts/:id retorna el detalle correcto", async () => {
    const response = await client.get<{ id: number; title: string }>("/posts/1");

    expect(response.status).toBe(200);
    expect(response.data.id).toBe(1);
  });

  it("POST /posts crea un recurso simulado y retorna 201", async () => {
    const response = await client.post<{ id: number; title: string }>("/posts", {
      title: "Movimiento simulado",
      body: "Depósito de prueba",
      userId: 1,
    });

    expect(response.status).toBe(201);
    expect(response.data).toHaveProperty("id");
  });

  it("un recurso inexistente lanza HttpError con statusCode 404", async () => {
    await expect(client.get("/users/999999")).rejects.toBeInstanceOf(HttpError);
    await expect(client.get("/users/999999")).rejects.toMatchObject({ statusCode: 404 });
  });
}, 15000);

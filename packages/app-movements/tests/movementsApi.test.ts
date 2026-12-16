import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setupServer } from "msw/node";
import { createHandlers } from "mock-api/handlers";
import { getMovementDetail, getMovements, registerMovement, updateMovement, deleteMovement, getMovementTypes } from "../src/api/movementsApi";
import { HttpClient } from "banking-api-client";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => server.resetHandlers(...createHandlers()));
afterAll(() => server.close());

describe("API bancaria simulada a través de banking-api-client", () => {
  it("consulta catálogo y completa POST, GET, PUT y DELETE con estado consistente", async () => {
    expect((await getMovementTypes()).data).toContainEqual({ id: "deposito", name: "Depósito" });
    const created = await registerMovement({ title: "Prueba", body: "Abono de prueba", userId: 1, typeId: "deposito" });
    expect(created.status).toBe(201);
    expect((await getMovements()).data[0]).toEqual(created.data);
    expect((await getMovementDetail(String(created.data.id))).data).toEqual(created.data);
    const updated = await updateMovement({ ...created.data, title: "Editado" });
    expect((await getMovementDetail(String(created.data.id))).data.title).toBe("Editado");
    expect(updated.status).toBe(200);
    expect((await deleteMovement(created.data.id)).status).toBe(204);
    expect((await getMovements()).data.some((item) => item.id === created.data.id)).toBe(false);
    await expect(getMovementDetail(String(created.data.id))).rejects.toMatchObject({ statusCode: 404 });
  });

  it("rechaza datos inválidos y permite simular errores y demora", async () => {
    await expect(registerMovement({ title: "", body: "Prueba", userId: 1, typeId: "invalido" }))
      .rejects.toMatchObject({ statusCode: 400 });
    const client = new HttpClient({ baseURL: `${window.location.origin}/api` });
    await expect(client.get("/movements?fail=true&delay=0")).rejects.toMatchObject({ statusCode: 500 });
    const started = Date.now();
    await client.get("/movements", { headers: { "X-Demo-Scenario": "slow" } });
    expect(Date.now() - started).toBeGreaterThanOrEqual(2400);
  });

  it("consulta cuentas y devuelve 404 para recursos inexistentes", async () => {
    const client = new HttpClient({ baseURL: `${window.location.origin}/api` });
    const accounts = await client.get<Array<{ id: number; balance: number }>>("/accounts?delay=0");
    expect(accounts.data).toHaveLength(3);
    expect(accounts.data[0]).toMatchObject({ id: 1, balance: 1500 });
    expect((await client.get("/accounts/1?delay=0")).data).toMatchObject({ id: 1 });
    await expect(client.get("/accounts/999?delay=0")).rejects.toMatchObject({ statusCode: 404 });
    await expect(deleteMovement(999)).rejects.toMatchObject({ statusCode: 404 });
  });

  it("no aplica escrituras simuladas que vencen durante la demora", async () => {
    const config = { headers: { "X-Demo-Scenario": "timeout" }, timeoutMs: 600 };
    const original = (await getMovementDetail("1")).data;
    await Promise.all([
      expect(registerMovement({ title: "No guardar", body: "Prueba", userId: 1, typeId: "deposito" }, config)).rejects.toMatchObject({ statusCode: 0 }),
      expect(updateMovement({ ...original, title: "No actualizar" }, config)).rejects.toMatchObject({ statusCode: 0 }),
      expect(deleteMovement(original.id, config)).rejects.toMatchObject({ statusCode: 0 }),
    ]);
    // Espera también la resolución del handler, no solo el rechazo de fetch.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    expect((await getMovements()).data).toHaveLength(3);
    expect((await getMovementDetail("1")).data).toEqual(original);
  });
});

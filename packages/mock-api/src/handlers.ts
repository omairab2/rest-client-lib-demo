import { delay, http, HttpResponse } from "msw";
import type { Account, Movement, MovementType, NewMovement } from "./contracts";
import { demoScenario } from "./scenarios";

const accounts: Account[] = Array.from({ length: 3 }, (_, index) => ({
  id: index + 1,
  name: index % 2 === 0 ? "Cuenta de ahorros" : "Cuenta corriente",
  number: `**** ${4100 + index}`,
  currency: "PEN",
  balance: 1500 + index * 350,
}));

const movementTypes: MovementType[] = [
  { id: "deposito", name: "Depósito" },
  { id: "retiro", name: "Retiro" },
  { id: "transferencia", name: "Transferencia" },
  { id: "pago", name: "Pago" },
];

const examples = [
  { title: "Sueldo", body: "Abono mensual.", typeId: "deposito" },
  { title: "Pago de luz", body: "Recibo de electricidad.", typeId: "pago" },
  { title: "Transferencia propia", body: "De corriente a ahorros.", typeId: "transferencia" },
  { title: "Supermercado", body: "Compra con débito.", typeId: "pago" },
  { title: "Retiro de efectivo", body: "Retiro en cajero.", typeId: "retiro" },
  { title: "Pago de internet", body: "Servicio mensual.", typeId: "pago" },
];

function isNewMovement(value: unknown): value is NewMovement {
  if (typeof value !== "object" || value === null) return false;
  return "title" in value && typeof value.title === "string" && value.title.trim().length > 0
    && "body" in value && typeof value.body === "string" && value.body.trim().length > 0
    && "typeId" in value && movementTypes.some((type) => type.id === value.typeId)
    && "userId" in value && accounts.some((account) => account.id === value.userId);
}

export function createHandlers() {
  let movements: Movement[] = examples.slice(0, 3).map((example, index) => ({
    ...example,
    id: index + 1,
    userId: 1,
  }));
  let nextId = 4;

  return [
    http.all("*/api/*", async ({ request }) => {
      const url = new URL(request.url);
      const scenario = request.headers.get("X-Demo-Scenario");
      const milliseconds = Number(url.searchParams.get("delay") ?? (scenario === "slow" ? 2500 : scenario === "timeout" ? 1500 : 200));
      await delay(Number.isFinite(milliseconds) ? Math.min(Math.max(milliseconds, 0), 5000) : 200);
      if (request.signal.aborted) return new HttpResponse(null, { status: 499 });
      const selected = demoScenario(scenario ?? "");
      const forcedStatus = url.searchParams.get("fail") === "true" ? 500 : selected && "status" in selected ? selected.status : undefined;
      if (forcedStatus) {
        return HttpResponse.json({ message: `Error HTTP ${forcedStatus}.` }, { status: forcedStatus });
      }
      if (request.method === "GET" && scenario === "empty" && /\/(accounts|movements)$/.test(url.pathname)) {
        return HttpResponse.json([]);
      }
      if (request.method === "GET" && scenario === "not-found" && /\/(accounts|movements)\/[^/]+$/.test(url.pathname)) {
        return HttpResponse.json({ message: "Registro no encontrado en este escenario." }, { status: 404 });
      }
    }),
    http.get("*/api/accounts", () => HttpResponse.json(accounts)),
    http.get("*/api/accounts/:id", ({ params }) => {
      const account = accounts.find((item) => item.id === Number(params.id));
      return account ? HttpResponse.json(account) : HttpResponse.json({ message: "Cuenta no encontrada." }, { status: 404 });
    }),
    http.get("*/api/movement-types", () => HttpResponse.json(movementTypes)),
    http.get("*/api/movements", () => HttpResponse.json(movements)),
    http.get("*/api/movements/:id", ({ params }) => {
      const movement = movements.find((item) => item.id === Number(params.id));
      return movement ? HttpResponse.json(movement) : HttpResponse.json({ message: "Movimiento no encontrado." }, { status: 404 });
    }),
    http.post("*/api/movements", async ({ request }) => {
      const body: unknown = await request.json();
      if (!isNewMovement(body)) return HttpResponse.json({ message: "Datos de movimiento inválidos." }, { status: 400 });
      const movement: Movement = { title: body.title.trim(), body: body.body.trim(), userId: body.userId, typeId: body.typeId, id: nextId++ };
      movements.unshift(movement);
      return HttpResponse.json(movement, { status: 201 });
    }),
    http.put("*/api/movements/:id", async ({ params, request }) => {
      const index = movements.findIndex((item) => item.id === Number(params.id));
      if (index < 0) return HttpResponse.json({ message: "Movimiento no encontrado." }, { status: 404 });
      const body: unknown = await request.json();
      if (!isNewMovement(body)) return HttpResponse.json({ message: "Datos de movimiento inválidos." }, { status: 400 });
      const movement: Movement = { title: body.title.trim(), body: body.body.trim(), userId: body.userId, typeId: body.typeId, id: Number(params.id) };
      movements[index] = movement;
      return HttpResponse.json(movement);
    }),
    http.delete("*/api/movements/:id", ({ params }) => {
      const id = Number(params.id);
      if (!movements.some((item) => item.id === id)) return HttpResponse.json({ message: "Movimiento no encontrado." }, { status: 404 });
      movements = movements.filter((item) => item.id !== id);
      return new HttpResponse(null, { status: 204 });
    }),
  ];
}

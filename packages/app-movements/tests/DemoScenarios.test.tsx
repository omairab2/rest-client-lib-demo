import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setupServer } from "msw/node";
import { createHandlers } from "mock-api/handlers";
import { DemoScenarioPanel, DemoScenarioProvider } from "demo-ui";
import { MovementsList } from "../src/pages/MovementsList";
import { MovementDetail } from "../src/pages/MovementDetail";
import { CreateMovement } from "../src/pages/CreateMovement";
import { getMovementDetail, getMovements } from "../src/api/movementsApi";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => server.resetHandlers(...createHandlers()));
afterAll(() => server.close());

function renderDemo() {
  render(<MemoryRouter><DemoScenarioProvider>
    <DemoScenarioPanel mutations />
    <Routes>
      <Route path="/" element={<MovementsList />} />
      <Route path="/movements/:id" element={<MovementDetail />} />
      <Route path="/new" element={<CreateMovement />} />
    </Routes>
  </DemoScenarioProvider></MemoryRouter>);
  fireEvent.click(screen.getByText("Escenarios de demo", { exact: false, selector: "summary" }));
}

function scenario(value: string) {
  fireEvent.change(screen.getByLabelText("Escenario"), { target: { value } });
}

function operation(value: string) {
  fireEvent.change(screen.getByLabelText("Aplicar a"), { target: { value } });
}

describe("Escenarios de demo con HttpClient y MSW reales", () => {
  it("muestra vacío sin borrar datos y restablece el listado", async () => {
    renderDemo();
    expect(await screen.findByRole("heading", { name: "Sueldo" })).toBeInTheDocument();
    scenario("empty");
    expect(await screen.findByText("No hay resultados para mostrar.")).toBeInTheDocument();
    expect((await getMovements()).data).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Restablecer escenario" }));
    expect(await screen.findByRole("heading", { name: "Sueldo" })).toBeInTheDocument();
  });

  it("presenta error 503 sin modificar el registro, permite reintentar y recupera el servicio al restablecer", async () => {
    renderDemo();
    await screen.findByRole("heading", { name: "Sueldo" });
    scenario("unavailable");
    expect(await screen.findByRole("alert")).toHaveTextContent("código 503");
    expect((await getMovementDetail("1")).data.title).toBe("Sueldo");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(screen.getByRole("status")).toHaveTextContent("Cargando");
    expect(await screen.findByRole("alert")).toHaveTextContent("código 503");
    scenario("normal");
    expect(await screen.findByRole("heading", { name: "Sueldo" })).toBeInTheDocument();
  });

  it("distingue timeout de error HTTP y muestra carga sin cancelación manual", async () => {
    renderDemo();
    scenario("timeout");
    expect(await screen.findByRole("alert")).toHaveTextContent("Se agotó el tiempo de espera");
    expect(screen.queryByText(/código 0/)).not.toBeInTheDocument();
    scenario("slow");
    expect(screen.getByRole("status")).toHaveTextContent("Cargando");
    expect(screen.queryByRole("button", { name: "Cancelar consulta" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    scenario("normal");
    expect(await screen.findByRole("heading", { name: "Sueldo" })).toBeInTheDocument();
  });

  it("simula 404 solo en detalles y permite volver sin eliminar registros", async () => {
    renderDemo();
    scenario("not-found");
    await screen.findByRole("heading", { name: "Sueldo" });
    fireEvent.click(screen.getAllByRole("link", { name: "Ver detalle" })[0]);
    expect(await screen.findByRole("alert")).toHaveTextContent("Este movimiento no existe");
    fireEvent.click(screen.getByRole("link", { name: /Volver a movimientos/ }));
    expect(await screen.findByRole("heading", { name: "Sueldo" })).toBeInTheDocument();
    expect((await getMovementDetail("1")).data.title).toBe("Sueldo");
  });

  it("aplica Registrar solo al POST, sin bloquear las consultas", async () => {
    renderDemo();
    await screen.findByRole("heading", { name: "Sueldo" });
    operation("POST");
    scenario("unavailable");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sueldo" })).toBeInTheDocument();
  });

  it("conserva el formulario tras un POST fallido y permite enviarlo al recuperar el servicio", async () => {
    renderDemo();
    await screen.findByRole("heading", { name: "Sueldo" });
    operation("POST");
    scenario("unavailable");
    fireEvent.click(screen.getByRole("link", { name: "+ Registrar movimiento" }));
    await screen.findByRole("option", { name: "Depósito" });
    fireEvent.change(screen.getByLabelText("Tipo de movimiento"), { target: { value: "deposito" } });
    fireEvent.change(screen.getByLabelText("Concepto"), { target: { value: "Abono" } });
    fireEvent.change(screen.getByLabelText("Detalle"), { target: { value: "Prueba" } });
    fireEvent.click(screen.getByRole("button", { name: "Registrar movimiento" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("código 503");
    expect(screen.getByLabelText("Concepto")).toHaveValue("Abono");
    scenario("normal");
    fireEvent.click(screen.getByRole("button", { name: "Registrar movimiento" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Movimiento registrado");
    expect((await getMovements()).data[0].title).toBe("Abono");
  });
});

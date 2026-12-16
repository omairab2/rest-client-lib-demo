import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "banking-api-client";
import { CreateMovement } from "../src/pages/CreateMovement";
import * as movementsApi from "../src/api/movementsApi";

function renderWithRouter() {
  return render(
    <MemoryRouter initialEntries={["/new"]}>
      <Routes>
        <Route path="/new" element={<CreateMovement />} />
        <Route path="/movements/:id" element={<div>Detalle de movimiento</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("CreateMovement", () => {
  afterEach(() => vi.restoreAllMocks());

  it("confirma el movimiento simulado sin navegar a un detalle inexistente", async () => {
    vi.spyOn(movementsApi, "getMovementTypes").mockResolvedValue({
      data: [{ id: "deposito", name: "Depósito" }], status: 200, headers: {},
    });
    const registerSpy = vi.spyOn(movementsApi, "registerMovement").mockResolvedValue({
      data: { id: 101, title: "Depósito", body: "Prueba", userId: 1, typeId: "deposito" },
      status: 201,
      headers: {},
    });

    renderWithRouter();

    await screen.findByRole("option", { name: "Depósito" });
    fireEvent.change(screen.getByLabelText(/tipo de movimiento/i), { target: { value: "deposito" } });
    fireEvent.change(screen.getByLabelText(/concepto/i), { target: { value: "Depósito" } });
    fireEvent.change(screen.getByLabelText(/detalle/i), { target: { value: "Prueba" } });
    fireEvent.click(screen.getByRole("button", { name: /registrar movimiento/i }));

    await waitFor(() => expect(registerSpy).toHaveBeenCalledWith({
      title: "Depósito",
      body: "Prueba",
      userId: 1,
      typeId: "deposito",
    }, undefined));
    expect(await screen.findByRole("status")).toHaveTextContent("Movimiento registrado");
    expect(screen.getByRole("status")).toHaveTextContent("ya aparece en el listado");
    expect(screen.getByRole("status")).toHaveTextContent("Depósito");
    expect(screen.getByRole("status")).toHaveTextContent("Prueba");
    expect(screen.queryByText("Detalle de movimiento")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /registrar otro movimiento/i }));
    expect(screen.getByLabelText(/concepto/i)).toHaveValue("");
    expect(screen.getByLabelText(/detalle/i)).toHaveValue("");
  });

  it("muestra un error si el registro falla y no navega", async () => {
    vi.spyOn(movementsApi, "getMovementTypes").mockResolvedValue({
      data: [{ id: "deposito", name: "Depósito" }], status: 200, headers: {},
    });
    vi.spyOn(movementsApi, "registerMovement").mockRejectedValue(
      new HttpError("Request failed with status 500", 500)
    );

    renderWithRouter();

    await screen.findByRole("option", { name: "Depósito" });
    fireEvent.change(screen.getByLabelText(/tipo de movimiento/i), { target: { value: "deposito" } });
    fireEvent.change(screen.getByLabelText(/concepto/i), { target: { value: "Depósito" } });
    fireEvent.change(screen.getByLabelText(/detalle/i), { target: { value: "Prueba" } });
    fireEvent.click(screen.getByRole("button", { name: /registrar movimiento/i }));

    await waitFor(() =>
      expect(screen.getByText(/no se pudo registrar el movimiento/i)).toBeInTheDocument()
    );
  });

  it("permite reintentar si falla la carga de tipos", async () => {
    vi.spyOn(movementsApi, "getMovementTypes")
      .mockRejectedValueOnce(new HttpError("Error de red", 0))
      .mockResolvedValueOnce({ data: [{ id: "retiro", name: "Retiro" }], status: 200, headers: {} });

    renderWithRouter();
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudieron cargar");
    expect(screen.getByRole("button", { name: "Registrar movimiento" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("option", { name: "Retiro" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Registrar movimiento" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/tipo de movimiento/i), { target: { value: "retiro" } });
    fireEvent.change(screen.getByLabelText(/concepto/i), { target: { value: "Retiro" } });
    fireEvent.change(screen.getByLabelText(/detalle/i), { target: { value: "Cajero" } });
    expect(screen.getByRole("button", { name: "Registrar movimiento" })).toBeEnabled();
  });
});

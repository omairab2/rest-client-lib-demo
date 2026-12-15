import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "http-core";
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
  it("registra un movimiento y navega al detalle creado", async () => {
    const registerSpy = vi.spyOn(movementsApi, "registerMovement").mockResolvedValue({
      data: { id: 101, title: "Depósito", body: "Prueba", userId: 1 },
      status: 201,
      headers: {},
    });

    renderWithRouter();

    fireEvent.change(screen.getByLabelText(/concepto/i), { target: { value: "Depósito" } });
    fireEvent.change(screen.getByLabelText(/detalle/i), { target: { value: "Prueba" } });
    fireEvent.click(screen.getByRole("button", { name: /registrar movimiento/i }));

    await waitFor(() => expect(registerSpy).toHaveBeenCalledWith({
      title: "Depósito",
      body: "Prueba",
      userId: 1,
    }));
    await waitFor(() => expect(screen.getByText("Detalle de movimiento")).toBeInTheDocument());
  });

  it("muestra un error si el registro falla y no navega", async () => {
    vi.spyOn(movementsApi, "registerMovement").mockRejectedValue(
      new HttpError("Request failed with status 500", 500)
    );

    renderWithRouter();

    fireEvent.change(screen.getByLabelText(/concepto/i), { target: { value: "Depósito" } });
    fireEvent.change(screen.getByLabelText(/detalle/i), { target: { value: "Prueba" } });
    fireEvent.click(screen.getByRole("button", { name: /registrar movimiento/i }));

    await waitFor(() =>
      expect(screen.getByText(/no se pudo registrar el movimiento/i)).toBeInTheDocument()
    );
  });
});

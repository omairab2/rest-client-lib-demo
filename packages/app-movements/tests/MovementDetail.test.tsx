import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MovementsList } from "../src/pages/MovementsList";
import * as api from "../src/api/movementsApi";

const movement = { id: 1, title: "Original", body: "Detalle original", userId: 1, typeId: "deposito" };

function renderDetail() {
  vi.spyOn(api, "getMovements").mockResolvedValue({ data: [movement], status: 200, headers: {} });
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes><Route path="/" element={<MovementsList />} /></Routes>
    </MemoryRouter>
  );
}

describe("MovementsList mutations", () => {
  afterEach(() => vi.restoreAllMocks());

  it("envía PUT, indica carga y presenta los datos devueltos", async () => {
    let resolveUpdate!: (value: Awaited<ReturnType<typeof api.updateMovement>>) => void;
    const update = vi.spyOn(api, "updateMovement").mockImplementation(() =>
      new Promise((resolve) => { resolveUpdate = resolve; })
    );
    renderDetail();
    fireEvent.click(await screen.findByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Concepto"), { target: { value: "Actualizado" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(screen.getByRole("button", { name: "Guardando…" })).toBeDisabled();
    expect(update).toHaveBeenCalledWith({ ...movement, title: "Actualizado" }, undefined);
    resolveUpdate({ data: { ...movement, title: "Actualizado" }, status: 200, headers: {} });
    expect(await screen.findByRole("heading", { name: "Actualizado" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Cambios guardados");
  });

  it("muestra el aviso solo al responder y lo retira después", async () => {
    let resolveDelete!: (value: Awaited<ReturnType<typeof api.deleteMovement>>) => void;
    vi.spyOn(api, "deleteMovement").mockImplementation(() => new Promise((resolve) => { resolveDelete = resolve; }));
    renderDetail();
    fireEvent.click(await screen.findByRole("button", { name: "Eliminar" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar eliminación" }));
    expect(screen.getByRole("button", { name: "Eliminando…" })).toBeDisabled();
    expect(screen.queryByText("Movimiento eliminado.")).not.toBeInTheDocument();
    await act(async () => { resolveDelete({ data: undefined, status: 204, headers: {} }); });
    expect(await screen.findByRole("status")).toHaveTextContent("Movimiento eliminado");
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 2000)); });
    expect(screen.queryByText("Movimiento eliminado.")).not.toBeInTheDocument();
  });

  it("permite cancelar DELETE y solo elimina tras confirmar", async () => {
    const remove = vi.spyOn(api, "deleteMovement").mockResolvedValue({ data: undefined, status: 204, headers: {} });
    renderDetail();
    fireEvent.click(await screen.findByRole("button", { name: "Eliminar" }));
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("button", { name: "Confirmar eliminación" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar eliminación" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Movimiento eliminado");
    expect(remove).toHaveBeenCalledWith(1, undefined);
    expect(screen.queryByRole("heading", { name: "Original" })).not.toBeInTheDocument();
  });

  it("conserva los datos y permite reintentar un PUT fallido", async () => {
    vi.spyOn(api, "updateMovement").mockRejectedValue(new Error("network"));
    renderDetail();
    fireEvent.click(await screen.findByRole("button", { name: "Editar" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo actualizar");
    expect(screen.getByLabelText("Concepto")).toHaveValue("Original");
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeEnabled();
  });

  it("conserva el movimiento tras un DELETE fallido", async () => {
    vi.spyOn(api, "deleteMovement").mockRejectedValue(new Error("network"));
    renderDetail();
    fireEvent.click(await screen.findByRole("button", { name: "Eliminar" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar eliminación" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo eliminar");
    await waitFor(() => expect(screen.getByRole("button", { name: "Confirmar eliminación" })).toBeEnabled());
    expect(screen.getByRole("heading", { name: "Original" })).toBeInTheDocument();
  });
});

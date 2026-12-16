import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "banking-api-client";
import { MovementsList } from "../src/pages/MovementsList";
import * as movementsApi from "../src/api/movementsApi";

describe("MovementsList", () => {
  it("muestra el skeleton mientras carga y luego la lista de movimientos", async () => {
    vi.spyOn(movementsApi, "getMovements").mockResolvedValue({
      data: [{ id: 1, title: "deposito inicial", body: "detalle", userId: 1, typeId: "deposito" }],
      status: 200,
      headers: {},
    });

    render(
      <MemoryRouter>
        <MovementsList />
      </MemoryRouter>
    );

    expect(screen.getByTestId("skeleton-loader")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("deposito inicial")).toBeInTheDocument());
    expect(screen.queryByTestId("skeleton-loader")).not.toBeInTheDocument();
  });

  it("muestra un mensaje de error cuando la petición falla", async () => {
    vi.spyOn(movementsApi, "getMovements").mockRejectedValue(
      new HttpError("Request failed with status 500", 500)
    );

    render(
      <MemoryRouter>
        <MovementsList />
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getByText(/no se pudieron cargar los movimientos/i)).toBeInTheDocument()
    );
  });

  it("muestra los tres movimientos sin paginación", async () => {
    vi.spyOn(movementsApi, "getMovements").mockResolvedValue({
      data: Array.from({ length: 3 }, (_, index) => ({
        id: index + 1, title: `Movimiento ${index + 1}`, body: "detalle", userId: 1, typeId: "deposito",
      })),
      status: 200,
      headers: {},
    });

    render(<MemoryRouter><MovementsList /></MemoryRouter>);
    expect(await screen.findByText("Movimiento 1")).toBeInTheDocument();
    expect(screen.getByText("Movimiento 3")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Paginación" })).not.toBeInTheDocument();
  });
});

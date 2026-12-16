import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "banking-api-client";
import { AccountsList } from "../src/pages/AccountsList";
import * as accountsApi from "../src/api/accountsApi";

describe("AccountsList", () => {
  it("muestra el skeleton mientras carga y luego la lista de cuentas", async () => {
    vi.spyOn(accountsApi, "getAccounts").mockResolvedValue({
      data: [
        {
          id: 1,
          name: "Juan Pérez",
          number: "**** 4100",
          currency: "PEN",
          balance: 2500,
        },
      ],
      status: 200,
      headers: {},
    });

    render(
      <MemoryRouter>
        <AccountsList />
      </MemoryRouter>
    );

    expect(screen.getByTestId("skeleton-loader")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("Juan Pérez")).toBeInTheDocument());
    expect(screen.queryByTestId("skeleton-loader")).not.toBeInTheDocument();
  });

  it("muestra el código HTTP del error de la librería instalada", async () => {
    vi.spyOn(accountsApi, "getAccounts").mockRejectedValue(
      new HttpError("Request failed with status 500", 500)
    );

    render(
      <MemoryRouter>
        <AccountsList />
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/no se pudieron cargar las cuentas \(código 500\)/i)
    );
  });

  it("muestra las tres cuentas y el contador, sin paginación", async () => {
    vi.spyOn(accountsApi, "getAccounts").mockResolvedValue({
      data: Array.from({ length: 3 }, (_, index) => ({
        id: index + 1, name: `Cuenta ${index + 1}`, number: `**** ${index}`,
        currency: "PEN", balance: 2500,
      })),
      status: 200,
      headers: {},
    });

    render(<MemoryRouter><AccountsList /></MemoryRouter>);
    expect(await screen.findByText("Cuenta 1")).toBeInTheDocument();
    expect(screen.getByText("Cuenta 3")).toBeInTheDocument();
    expect(screen.queryByText(/cuentas$/)).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Paginación" })).not.toBeInTheDocument();
  });

  it("aborta al desmontar e ignora la respuesta tardía al volver a montar", async () => {
    const response = { data: [{ id: 1, name: "Cuenta recuperada", number: "**** 4100", currency: "PEN", balance: 1500 }], status: 200, headers: {} };
    let resolveRequest!: (value: typeof response) => void;
    const query = vi.spyOn(accountsApi, "getAccounts")
      .mockImplementationOnce(() => new Promise((resolve) => { resolveRequest = resolve; }))
      .mockResolvedValue(response);
    const { unmount } = render(<MemoryRouter><AccountsList /></MemoryRouter>);
    const signal = query.mock.calls[0][0]?.signal;
    expect(screen.queryByRole("button", { name: "Cancelar consulta" })).not.toBeInTheDocument();
    unmount();
    expect(signal?.aborted).toBe(true);
    render(<MemoryRouter><AccountsList /></MemoryRouter>);
    expect(await screen.findByText("Cuenta recuperada")).toBeInTheDocument();
    const staleResponse = { ...response, data: [{ ...response.data[0], name: "Cuenta desactualizada" }] };
    await act(async () => { resolveRequest(staleResponse); });
    expect(screen.queryByText("Cuenta desactualizada")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Cuenta recuperada")).toBeInTheDocument();
  });
});

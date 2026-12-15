import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "http-core";
import { AccountsList } from "../src/pages/AccountsList";
import * as accountsApi from "../src/api/accountsApi";

describe("AccountsList", () => {
  it("muestra el skeleton mientras carga y luego la lista de cuentas", async () => {
    vi.spyOn(accountsApi, "getAccounts").mockResolvedValue({
      data: [
        {
          id: 1,
          name: "Juan Pérez",
          email: "juan@test.com",
          phone: "123",
          company: { name: "ACME" },
          address: { city: "Lima", street: "Av. Siempre Viva" },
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

  it("muestra un mensaje de error cuando la petición falla", async () => {
    vi.spyOn(accountsApi, "getAccounts").mockRejectedValue(
      new HttpError("Request failed with status 500", 500)
    );

    render(
      <MemoryRouter>
        <AccountsList />
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getByText(/no se pudieron cargar las cuentas/i)).toBeInTheDocument()
    );
  });
});

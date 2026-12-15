import { HttpClient } from "http-core";

/**
 * Instancia única del cliente HTTP para esta app.
 * Acá se define el baseURL y headers específicos de "Cuentas" — la librería
 * en sí no sabe nada de esto, solo expone el mecanismo de configuración.
 */
export const httpClient = new HttpClient({
  baseURL: "https://jsonplaceholder.typicode.com",
  timeoutMs: 8000,
});

/**
 * Representa una cuenta bancaria. Mapeamos el recurso público `/users` de
 * JSONPlaceholder como si fuera el catálogo de cuentas del banco, ya que el
 * reto permite usar "servicios REST simulados" en vez de un backend real.
 */
export interface Account {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: { name: string };
  address: { city: string; street: string };
}

export function getAccounts() {
  return httpClient.get<Account[]>("/users");
}

export function getAccountDetail(id: string) {
  return httpClient.get<Account>(`/users/${id}`);
}

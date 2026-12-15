import { HttpClient } from "http-core";

/**
 * Instancia única del cliente HTTP para esta app. Misma librería que usa
 * "Cuentas", pero configurada de forma independiente — cada consumidor
 * decide su propio baseURL/headers sin tocar el código de la librería.
 */
export const httpClient = new HttpClient({
  baseURL: "https://jsonplaceholder.typicode.com",
  timeoutMs: 8000,
});

/**
 * Representa un movimiento. Mapeamos el recurso público `/posts` de
 * JSONPlaceholder como si fuera el historial de movimientos de una cuenta.
 */
export interface Movement {
  id: number;
  title: string;
  body: string;
  userId: number;
}

export type NewMovement = Omit<Movement, "id">;

export function getMovements() {
  return httpClient.get<Movement[]>("/posts");
}

export function getMovementDetail(id: string) {
  return httpClient.get<Movement>(`/posts/${id}`);
}

export function registerMovement(movement: NewMovement) {
  return httpClient.post<Movement>("/posts", movement);
}

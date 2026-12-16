import { HttpClient, type RequestConfig } from "banking-api-client";
import type { Movement, MovementType, NewMovement } from "mock-api";

export type { Movement, MovementType, NewMovement } from "mock-api";

export const httpClient = new HttpClient({
  baseURL: `${window.location.origin}/api`,
  timeoutMs: 8000,
});

export function getMovementTypes(config?: RequestConfig) {
  return httpClient.get<MovementType[]>("/movement-types", config);
}

export function getMovements(config?: RequestConfig) {
  return httpClient.get<Movement[]>("/movements", config);
}

export function getMovementDetail(id: string, config?: RequestConfig) {
  return httpClient.get<Movement>(`/movements/${id}`, config);
}

export function registerMovement(movement: NewMovement, config?: RequestConfig) {
  return httpClient.post<Movement>("/movements", movement, config);
}

export function updateMovement(movement: Movement, config?: RequestConfig) {
  return httpClient.put<Movement>(`/movements/${movement.id}`, movement, config);
}

export function deleteMovement(id: number, config?: RequestConfig) {
  return httpClient.delete<void>(`/movements/${id}`, config);
}

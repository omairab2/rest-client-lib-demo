import { HttpClient, type RequestConfig } from "banking-api-client";
import type { Account } from "mock-api";

export type { Account } from "mock-api";

export const httpClient = new HttpClient({
  baseURL: `${window.location.origin}/api`,
  timeoutMs: 8000,
});

export function getAccounts(config?: RequestConfig) {
  return httpClient.get<Account[]>("/accounts", config);
}

export function getAccountDetail(id: string, config?: RequestConfig) {
  return httpClient.get<Account>(`/accounts/${id}`, config);
}

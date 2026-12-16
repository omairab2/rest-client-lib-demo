import { setupWorker } from "msw/browser";
import { createHandlers } from "./handlers";

export async function startMocks() {
  const worker = setupWorker(...createHandlers());
  await worker.start({ onUnhandledRequest: "bypass" });
}

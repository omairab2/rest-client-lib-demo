import { setupWorker } from "msw/browser";
import { createHandlers } from "./handlers";

export async function startMocks(baseUrl: string) {
  const worker = setupWorker(...createHandlers());
  await worker.start({
    serviceWorker: { url: `${baseUrl}mockServiceWorker.js` },
    onUnhandledRequest: "bypass",
  });
}

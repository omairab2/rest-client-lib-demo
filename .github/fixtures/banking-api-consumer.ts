import { strict as assert } from "node:assert";
import { createServer } from "node:http";
import { once } from "node:events";
import { HttpClient, type ApiResponse } from "banking-api-client";

async function main() {
  const server = createServer((request, response) => {
    assert.equal(request.method, "GET");
    assert.equal(request.url, "/health");
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ healthy: true }));
  });

  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    assert(address && typeof address !== "string");
    const client = new HttpClient({
      baseURL: `http://127.0.0.1:${address.port}`,
      timeoutMs: 2000,
    });
    const response: ApiResponse<{ healthy: boolean }> = await client.get("/health");
    assert.equal(response.status, 200);
    assert.equal(response.data.healthy, true);
  } finally {
    server.close();
  }
}

void main();

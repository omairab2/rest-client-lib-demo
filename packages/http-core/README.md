# http-core

Cliente HTTP configurable y agnóstico de framework: operaciones REST tipadas (`GET`/`POST`/`PUT`/`DELETE`), manejo centralizado de errores y un patrón reutilizable para estados de carga.

No conoce ningún dominio de negocio (cuentas, movimientos, usuarios, etc.) — eso lo define cada consumidor al instanciarlo.

## Instalación

Dentro de este monorepo, cualquier paquete en `packages/` puede declararla como dependencia de workspace:

```json
{
  "dependencies": {
    "http-core": "workspace:*"
  }
}
```

Fuera del monorepo, se instalaría igual que cualquier paquete npm publicado (`npm install http-core`) una vez generado el `.tgz` (ver `pnpm pack`) o publicado a un registry.

## Uso básico

```ts
import { HttpClient } from "http-core";

const client = new HttpClient({
  baseURL: "https://jsonplaceholder.typicode.com",
  headers: { "Content-Type": "application/json" },
  timeoutMs: 8000,
});

interface Account {
  id: number;
  name: string;
}

// GET tipado
const response = await client.get<Account[]>("/users");
console.log(response.data); // Account[]

// POST
await client.post<Account>("/users", { name: "Nueva cuenta" });
```

## Manejo de errores

Cualquier falla (red, timeout, o respuesta HTTP no exitosa) se normaliza en una única clase `HttpError`:

```ts
import { HttpClient, HttpError } from "http-core";

try {
  await client.get("/users/999999");
} catch (error) {
  if (error instanceof HttpError) {
    console.log(error.statusCode); // 404
    console.log(error.body);       // body de la respuesta, si existe
  }
}
```

## Estados de carga sin acoplarse a un framework

`runRequest` estandariza el patrón `{ data, loading, error }`:

```ts
import { runRequest } from "http-core";

await runRequest(
  () => client.get<Account[]>("/users"),
  (state) => {
    // state.loading, state.data, state.error
  }
);
```

Cada consumidor puede envolver esto en un hook/signal propio de su framework (ver `src/hooks/useApiRequest.ts` en `app-accounts`/`app-movements` como ejemplo con React) — la lógica vive una sola vez, acá.

## Configuración de headers (incluye autenticación)

```ts
// Al hacer login, por ejemplo:
client.setHeader("Authorization", `Bearer ${token}`);

// Al cerrar sesión:
client.removeHeader("Authorization");
```

> Nota: esta librería solo gestiona *qué headers se envían*. Refresco de tokens, almacenamiento de sesión, y lógica de expiración son responsabilidad de una capa de autenticación superior, que puede llamar a `setHeader`/`removeHeader` cuando corresponda.

## Testing

El cliente depende de una interfaz `HttpTransport`, no de `fetch` directamente — por eso los tests unitarios pueden inyectar un transporte simulado sin red real:

```ts
const mockTransport = {
  request: vi.fn(async () => ({ data: { ok: true }, status: 200, headers: {} })),
};
const client = new HttpClient({ baseURL: "https://api.test" }, mockTransport);
```

Ver [`tests/HttpClient.test.ts`](./tests/HttpClient.test.ts) para más ejemplos, y [`tests/integration.test.ts`](./tests/integration.test.ts) para pruebas de integración reales contra JSONPlaceholder.

## Scripts

| Comando | Descripción |
|---|---|
| `pnpm build` | Genera `dist/` (ESM + CJS + `.d.ts`) con `tsup` |
| `pnpm test` | Corre pruebas unitarias + integración con Vitest |
| `pnpm test:ci` | Igual que `test`, con reporte de cobertura |
| `pnpm lint` | ESLint sobre `src/` |
| `pnpm typecheck` | Verifica tipos sin emitir archivos |

## Versionamiento

Ver [docs/ADR.md](../../docs/ADR.md#5-versionamiento-y-evolución) y [CHANGELOG.md](./CHANGELOG.md).

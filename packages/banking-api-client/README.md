# banking-api-client

Cliente HTTP configurable y agnóstico de framework: operaciones REST tipadas (`GET`/`POST`/`PUT`/`DELETE`), manejo centralizado de errores y un patrón reutilizable para estados de carga.

El nombre refleja la demo bancaria, pero su implementación no conoce ningún dominio de negocio (cuentas, movimientos, usuarios, etc.): eso lo define cada consumidor al instanciarlo. Los endpoints y datos bancarios simulados pertenecen al paquete separado `mock-api`.

## Instalación

### Desde GitHub Releases

Descarga el `.tgz` de la [release pública](https://github.com/omairab2/rest-client-lib-demo/releases/latest). No necesitas cuenta ni token. Guarda el archivo en la raíz de tu proyecto y usa el gestor de paquetes que ya tengas:

```bash
npm install ./banking-api-client-1.0.1.tgz
# o: pnpm add ./banking-api-client-1.0.1.tgz
# o: yarn add ./banking-api-client-1.0.1.tgz
```

El paquete no se publica en npm: `npm install banking-api-client` no instala el artefacto de este repositorio.

### Dentro del monorepo

Este repositorio usa **pnpm** por sus workspaces. Dentro del monorepo, cualquier paquete en `packages/` puede declarar la librería como dependencia de workspace:

```json
{
  "dependencies": {
    "banking-api-client": "workspace:*"
  }
}
```

Si prefieres generar el `.tgz` localmente, ejecuta `pnpm build` y luego `pnpm pack` en el directorio de este paquete. Instala el archivo resultante como en el ejemplo anterior.

## Uso básico

```ts
import { HttpClient } from "banking-api-client";

const client = new HttpClient({
  baseURL: "https://jsonplaceholder.typicode.com",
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

El transporte por defecto serializa el body como JSON y añade `Content-Type: application/json` si no configuraste otro. Si no hay body, no añade ese encabezado; si lo configuras explícitamente, sí se envía.

## Compatibilidad

La librería se compila a **ES2020**, sin dependencias en tiempo de ejecución, y se distribuye en ESM y CommonJS. Solo necesita `fetch` y `AbortController`:

- **Navegadores:** cualquier navegador moderno con esas APIs. No usa `AbortSignal.any` ni `AbortSignal.timeout`, que son más recientes.
- **Node.js:** el transporte por defecto usa `fetch` global, disponible sin habilitar flags desde Node.js 18.

En un entorno sin `fetch`, inyecta un `HttpTransport` propio o un polyfill; el resto del cliente no cambia.

## Manejo de errores

Cualquier falla (red, timeout, o respuesta HTTP no exitosa) se normaliza en una única clase `HttpError`:

```ts
import { HttpClient, HttpError } from "banking-api-client";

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
import { runRequest } from "banking-api-client";

await runRequest(
  () => client.get<Account[]>("/users"),
  (state) => {
    // state.loading, state.data, state.error
  }
);
```

Cada consumidor puede envolver esto en un hook/signal propio de su framework. Las apps de ejemplo comparten el adaptador React [`useApiRequest`](../demo-ui/src/requests.tsx), que gestiona el ciclo de vida de las consultas y permite reintentar sin introducir React en esta librería.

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

Ver [`tests/HttpClient.test.ts`](./tests/HttpClient.test.ts) y [`tests/FetchHttpTransport.test.ts`](./tests/FetchHttpTransport.test.ts) para pruebas sin red real, y [`tests/integration.test.ts`](./tests/integration.test.ts) para pruebas de integración contra JSONPlaceholder.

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

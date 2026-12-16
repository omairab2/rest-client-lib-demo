# banking-api-client

Cliente HTTP configurable y agnóstico de framework: operaciones REST tipadas (`GET`/`POST`/`PUT`/`DELETE`), manejo centralizado de errores y un patrón reutilizable para estados de carga.

El nombre refleja la demo bancaria, pero su implementación no conoce ningún dominio de negocio (cuentas, movimientos, usuarios, etc.): eso lo define cada consumidor al instanciarlo. Los endpoints y datos bancarios simulados pertenecen al paquete separado `mock-api`.

## Instalación

### Desde GitHub Releases

Descarga el `.tgz` de la [release pública](https://github.com/omairab2/rest-client-lib-demo/releases/latest). No necesitas cuenta ni token. Guarda el archivo en la raíz de tu proyecto y usa el gestor de paquetes que ya tengas:

```bash
npm install ./banking-api-client-1.1.1.tgz
# o: pnpm add ./banking-api-client-1.1.1.tgz
# o: yarn add ./banking-api-client-1.1.1.tgz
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
  baseURL: "https://api.example.com",
  headers: { "X-App": "cuentas" },
  timeoutMs: 8000,
});

interface Account {
  id: number;
  name: string;
}

// GET tipado
const { data, status } = await client.get<Account[]>("/accounts");

// POST con body JSON
await client.post<Account>("/accounts", { name: "Nueva cuenta" });

// Encabezados u otras opciones solo para esta petición
await client.get<Account>("/accounts/1", { headers: { "X-Trace-Id": "abc-123" } });
```

Cada respuesta incluye `data`, `status` y `headers`. El tipo genérico describe lo que esperas recibir; no valida el JSON en tiempo de ejecución.

El transporte por defecto serializa el body como JSON y añade `Content-Type: application/json` si no configuraste otro. Si no hay body, no añade ese encabezado; si lo configuras explícitamente, sí se envía.

### Límites conocidos

- **El body siempre se serializa con `JSON.stringify`**, aunque configures otro `Content-Type`. Para enviar `FormData` u otro formato, inyecta un `HttpTransport` propio.
- **Una respuesta sin cuerpo, como `204`, devuelve `data: undefined`.** Decláralo en el tipo, por ejemplo `client.delete<void>(...)`.

## API pública

| Export | Para qué sirve |
|---|---|
| `HttpClient` | `get`, `post`, `put` y `delete` tipados; `setHeader` y `removeHeader` para encabezados por defecto. |
| `HttpError` y `HttpErrorKind` | Error normalizado con `kind`, `statusCode`, `body` y `cause`. |
| `runRequest` | Publica los estados `{ data, loading, error }` de una petición sin depender de un framework. |
| `FetchHttpTransport` y `HttpTransport` | Transporte por defecto basado en `fetch` y el contrato para reemplazarlo. |
| `ApiResponse`, `HttpClientConfig`, `RequestConfig`, `RequestState`, `HttpHeaders`, `HttpMethod` | Tipos de configuración y respuesta. |

## Timeout y cancelación

`timeoutMs` se puede definir para todo el cliente o por petición. Para cancelar una petición que ya no necesitas, por ejemplo al salir de una pantalla, pasa un `AbortSignal`:

```ts
const controller = new AbortController();
const request = client.get<Account[]>("/accounts", { signal: controller.signal, timeoutMs: 3000 });

controller.abort(); // la petición falla con HttpError de kind "aborted"
```

Ambos mecanismos funcionan juntos: la petición se cancela con lo que ocurra primero. Cancelar un `POST` deja de esperar la respuesta, pero no deshace lo que el servidor ya pudo haber guardado.

## Compatibilidad

La librería se compila a **ES2020**, sin dependencias en tiempo de ejecución, y se distribuye en ESM y CommonJS. Solo necesita `fetch` y `AbortController`:

- **Navegadores:** cualquier navegador moderno con esas APIs. No usa `AbortSignal.any` ni `AbortSignal.timeout`, que son más recientes.
- **Node.js:** el transporte por defecto usa `fetch` global, disponible sin habilitar flags desde Node.js 18.

CI instala el `.tgz` generado en un proyecto independiente, valida sus tipos en ESM y CommonJS y ejecuta ambos formatos contra un servidor HTTP local con Node.js 22 y 24. Las otras versiones de Node no forman parte de esa matriz.

En un entorno sin `fetch`, inyecta un `HttpTransport` propio o un polyfill; el resto del cliente no cambia.

## Manejo de errores

Cualquier falla (red, timeout, cancelación o respuesta HTTP no exitosa) se normaliza en una única clase `HttpError`. Su propiedad `kind` indica el origen:

| `kind` | Cuándo ocurre | `statusCode` |
|---|---|---|
| `"http"` | El servidor respondió con un código no exitoso, como `404` o `503`. | El código HTTP |
| `"timeout"` | Se superó `timeoutMs`. | `0` |
| `"aborted"` | El consumidor canceló la petición con su `AbortSignal`. | `0` |
| `"network"` | No se pudo conectar con el servidor. | `0` |

```ts
import { HttpError } from "banking-api-client";

try {
  await client.get<Account>("/accounts/999");
} catch (error) {
  if (!(error instanceof HttpError)) throw error;

  if (error.kind === "http" && error.statusCode === 404) {
    showMessage("Esta cuenta no existe.");
  } else if (error.kind === "timeout" || error.kind === "network") {
    showRetry("El servicio no respondió. Inténtalo de nuevo.");
  } else if (error.kind === "aborted") {
    // El consumidor canceló la petición; normalmente no se muestra nada.
  }
}
```

La librería identifica el fallo; cada aplicación decide qué mensaje mostrar y cómo recuperarse. `error.body` contiene el cuerpo de la respuesta de error, si existe, y `error.cause` el error original.

Con un `HttpTransport` propio, `HttpClient` solo reclasifica como `"timeout"` los errores `"aborted"` causados por su tiempo límite. Los demás errores llegan tal como los lanza ese transporte.

## Estados de carga sin acoplarse a un framework

`runRequest` estandariza el patrón `{ data, loading, error }`:

```ts
import { runRequest } from "banking-api-client";

await runRequest(
  () => client.get<Account[]>("/accounts"),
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

La librería tiene 21 pruebas con Vitest:

- **Unitarias:** [`HttpClient.test.ts`](./tests/HttpClient.test.ts), [`FetchHttpTransport.test.ts`](./tests/FetchHttpTransport.test.ts) y [`runRequest.test.ts`](./tests/runRequest.test.ts) cubren métodos, encabezados, rutas, errores, timeout, cancelación y estados de carga.
- **Integración:** [`integration.test.ts`](./tests/integration.test.ts) levanta un servidor HTTP local y prueba el transporte `fetch` real con respuestas `200`, `201`, `204`, `404` y `503`, timeout, cancelación y fallo de conexión. No depende de servicios externos.

## Scripts

| Comando | Descripción |
|---|---|
| `pnpm build` | Genera `dist/` (ESM + CJS + `.d.ts`) con `tsup` |
| `pnpm test` | Corre pruebas unitarias + integración con Vitest |
| `pnpm test:ci` | Igual que `test`, con reporte de cobertura |
| `pnpm lint` | ESLint sobre `src/` |
| `pnpm typecheck` | Verifica tipos sin emitir archivos |

## Versionamiento

La versión actual es **1.1.1**. La librería sigue [Semantic Versioning](https://semver.org/lang/es/): las correcciones compatibles son `PATCH`, las capacidades nuevas compatibles son `MINOR` y cualquier cambio que rompa la API pública es `MAJOR`. Ver [docs/ADR.md](../../docs/ADR.md#5-versionamiento-y-evolución) y [CHANGELOG.md](./CHANGELOG.md).

## Autoría y licencia

Desarrollado por **Omaira Berroterán**, Software Engineer · [omairabb2@gmail.com](mailto:omairabb2@gmail.com) · [LinkedIn](https://www.linkedin.com/in/omaira-berroteran-413345120), con asistencia de GitHub Copilot. Proyecto de demostración distribuido bajo la [licencia MIT](./LICENSE), sin garantías.

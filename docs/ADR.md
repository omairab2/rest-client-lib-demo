# Decisiones arquitectónicas (ADR)

Decisiones de diseño de `banking-api-client` y su justificación: por qué se tomó cada una y qué se descartó conscientemente.

## 1. Librería "headless" (agnóstica de framework)

**Decisión:** `banking-api-client` no tiene ninguna dependencia de UI (React, Angular, etc.). Expone una clase `HttpClient` con métodos `get/post/put/delete`, tipados genéricamente, más un helper `runRequest` que estandariza el patrón `{ data, loading, error }` sin acoplarlo a ningún framework.

**Por qué:** Mantener el núcleo independiente de React permite que una app Angular, Vue o sin framework use el mismo cliente sin incorporar dependencias de interfaz ajenas.

**Qué se descartó:** Paquetes de adaptadores dedicados por framework (ej. `banking-api-client-react`, `banking-api-client-angular`). Las apps React comparten un hook simple (`useApiRequest`) en `demo-ui`, que conecta `runRequest` al ciclo de vida de React, aborta peticiones al desmontar y permite reintentar consultas. La librería HTTP sigue siendo agnóstica de framework.

## 2. Transporte intercambiable (`HttpTransport`)

**Decisión:** El `HttpClient` no llama a `fetch` directamente; depende de una interfaz `HttpTransport` con una implementación por defecto (`FetchHttpTransport`). Los tests unitarios inyectan un transporte simulado.

**Por qué:** Permite testear el comportamiento del cliente (headers, errores, métodos) sin red real, y deja la puerta abierta a cambiar de transporte (ej. XHR, axios) sin tocar la API pública.

## 3. Errores normalizados en una sola clase (`HttpError`)

**Decisión:** El transporte por defecto presenta fallos de red, timeout, cancelación y respuestas HTTP no exitosas como `HttpError`. Incluye `kind` (`"http"`, `"network"`, `"timeout"` o `"aborted"`), `statusCode` (`0` si no se obtuvo una respuesta) y el `body` de la respuesta si existe.

**Por qué:** Los consumidores pueden identificar el error con `error instanceof HttpError` sin duplicar la normalización. Cada app conserva la decisión sobre el mensaje y la acción de recuperación.

## 4. Configuración de headers, incluido `Authorization`

**Decisión:** El constructor de `HttpClient` acepta `headers` (aplicados a todas las requests) y expone `setHeader`/`removeHeader` para actualizarlos dinámicamente — por ejemplo, para setear un token `Authorization: Bearer <token>` tras un login.

**Por qué:** La aplicación puede enviar credenciales o metadatos de su API mediante la misma configuración de encabezados, sin delegar la gestión de sesión al cliente HTTP.

**Qué se descartó deliberadamente:** Lógica de refresh de tokens, almacenamiento de sesión, o validación de orígenes permitidos. Esa es responsabilidad de una capa de autenticación superior, no del cliente HTTP — mezclarla aquí violaría separación de responsabilidades y agregaría alcance no solicitado.

## 5. Versionamiento y evolución

**Decisión:** SemVer manual (sin tooling adicional como Nx/Changesets), documentado en [`CHANGELOG.md`](../packages/banking-api-client/CHANGELOG.md) de la librería:

- **PATCH:** correcciones sin cambiar la API pública.
- **MINOR:** nuevas capacidades (ej. nuevo método, nuevo campo opcional de config) que no rompen consumidores existentes.
- **MAJOR:** cualquier cambio que rompa la firma de métodos públicos o el comportamiento esperado.

**Por qué:** Es la estrategia estándar de la industria para librerías npm, fácil de explicar y de verificar, sin requerir herramientas de automatización que no aportan valor para el alcance de este proyecto.

## 6. Compatibilidad, timeout y cancelación

**Decisión:** La librería se compila a ES2020, no tiene dependencias en tiempo de ejecución y solo requiere `fetch` y `AbortController`. El timeout y la cancelación del consumidor se combinan con un único `AbortController` interno.

**Por qué:** Equipos con navegadores o versiones de Node distintas deben poder adoptarla. El transporte por defecto usa `fetch` global, disponible sin habilitar flags desde Node.js 18. El paquete no impone una versión de Node para no bloquear a quien inyecta su propio transporte.

**Qué se descartó:** `AbortSignal.any` y `AbortSignal.timeout`. Reducirían el código, pero exigen navegadores y entornos más recientes. Tampoco se usa `super(message, { cause })` en `HttpError`, porque requiere ES2022. En un entorno sin `fetch`, el consumidor puede inyectar su propio `HttpTransport`.

**Detalle:** El cliente por defecto agrega `Content-Type: application/json` solo cuando hay body y el consumidor no definió otro. Así, ese encabezado no dispara por sí solo un preflight CORS en una consulta `GET`. Los transportes inyectados conservan los encabezados que ya recibían.

## 7. Capacidades fuera del núcleo HTTP

**Decisión:** Estandarizar el envío de peticiones, los errores y los estados de carga sin imponer políticas que dependen de la API o del producto.

| No incluido | Motivo |
|---|---|
| Reintentos automáticos y backoff | No todas las operaciones se pueden repetir con seguridad. Una escritura que vence puede haberse aplicado en el servidor; antes de repetirla hay que considerar idempotencia y las reglas de la API. |
| Caché, invalidación y deduplicación de consultas | Qué datos se pueden reutilizar y cuándo dejan de ser válidos depende del dominio. Puede resolverse en una capa de datos sobre el cliente. |
| Paginación y filtros de negocio | Los contratos varían entre APIs (por ejemplo, cursor u offset). Los consumidores pueden construir sus consultas sin imponer un modelo común en el cliente HTTP. |
| Validación de esquemas en ejecución | Los genéricos de TypeScript describen el tipo esperado, pero no validan el JSON recibido. Si una API requiere esa garantía, el consumidor puede validar la respuesta con el esquema de su dominio. |
| Método `PATCH` | No es necesario para las operaciones actuales. Agregarlo después sería un cambio `MINOR`, sin afectar a los consumidores existentes. |

## 8. Demo de integración, fuera del paquete

**Decisión:** El portal, las apps de Cuentas y Movimientos, la API simulada con MSW (`mock-api`) y los componentes de `demo-ui` existen solo para demostrar la integración. Ninguno se incluye en el paquete instalable.

**Por qué:** La librería sigue usando `fetch` sin conocer los mocks ni los escenarios de error. La demo los activa con un encabezado propio (`X-Demo-Scenario`) que solo interpreta MSW. Así se pueden mostrar carga, errores y timeout reales sin depender de un backend ni contaminar el núcleo HTTP.

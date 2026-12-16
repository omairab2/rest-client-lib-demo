# Decisiones arquitectónicas (ADR)

Documento breve con las decisiones de diseño más relevantes de este proyecto y su justificación. El objetivo es que cada decisión sea defendible: por qué se tomó y qué se descartó conscientemente.

## 1. Librería "headless" (agnóstica de framework)

**Decisión:** `banking-api-client` no tiene ninguna dependencia de UI (React, Angular, etc.). Expone una clase `HttpClient` con métodos `get/post/put/delete`, tipados genéricamente, más un helper `runRequest` que estandariza el patrón `{ data, loading, error }` sin acoplarlo a ningún framework.

**Por qué:** El enunciado pide una librería "independiente de frameworks específicos". Si la librería conociera React (hooks, contexto, etc.), un equipo con Angular o Vue no podría reutilizarla sin reescribirla.

**Qué se descartó:** Paquetes de adaptadores dedicados por framework (ej. `banking-api-client-react`, `banking-api-client-angular`). Las apps React comparten un hook simple (`useApiRequest`) en `demo-ui`, que conecta `runRequest` al ciclo de vida de React, aborta peticiones al desmontar y permite reintentar consultas. La librería HTTP sigue siendo agnóstica de framework.

## 2. Transporte intercambiable (`HttpTransport`)

**Decisión:** El `HttpClient` no llama a `fetch` directamente; depende de una interfaz `HttpTransport` con una implementación por defecto (`FetchHttpTransport`). Los tests unitarios inyectan un transporte simulado.

**Por qué:** Permite testear el comportamiento del cliente (headers, errores, métodos) sin red real, y deja la puerta abierta a cambiar de transporte (ej. XHR, axios) sin tocar la API pública.

## 3. Errores normalizados en una sola clase (`HttpError`)

**Decisión:** Cualquier falla (de red, timeout, o respuesta HTTP no exitosa) se envuelve en una única clase `HttpError`, con `statusCode` (`0` para errores de red) y el `body` de la respuesta si existe.

**Por qué:** El enunciado pide "manejo centralizado de errores". Con un único tipo de error, todos los consumidores escriben la misma lógica de manejo (`if (error instanceof HttpError)`) sin duplicar parsing de distintos formatos de error.

## 4. Configuración de headers, incluido `Authorization`

**Decisión:** El constructor de `HttpClient` acepta `headers` (aplicados a todas las requests) y expone `setHeader`/`removeHeader` para actualizarlos dinámicamente — por ejemplo, para setear un token `Authorization: Bearer <token>` tras un login.

**Por qué:** El enunciado pide "configuración de encabezados"; un header de autenticación es un caso de uso directo de esa misma feature, relevante en un entorno bancario.

**Qué se descartó deliberadamente:** Lógica de refresh de tokens, almacenamiento de sesión, o validación de orígenes permitidos. Esa es responsabilidad de una capa de autenticación superior, no del cliente HTTP — mezclarla aquí violaría separación de responsabilidades y agregaría alcance no solicitado.

## 5. Versionamiento y evolución

**Decisión:** SemVer manual (sin tooling adicional como Nx/Changesets), documentado en [`CHANGELOG.md`](../CHANGELOG.md) de la librería:

- **PATCH:** correcciones sin cambiar la API pública.
- **MINOR:** nuevas capacidades (ej. nuevo método, nuevo campo opcional de config) que no rompen consumidores existentes.
- **MAJOR:** cualquier cambio que rompa la firma de métodos públicos o el comportamiento esperado.

**Por qué:** Es la estrategia estándar de la industria para librerías npm, fácil de explicar y de verificar, sin requerir herramientas de automatización que no aportan valor para el alcance de este proyecto.

## 6. API bancaria simulada en un paquete separado

`mock-api` contiene contratos, datos ficticios y handlers MSW. Cada aplicación inicia su worker antes de renderizar; `banking-api-client` sigue usando fetch sin conocer los mocks. El mismo conjunto de handlers se usa en las pruebas de integración con MSW en Node.

Esto evita adaptar publicaciones y usuarios de una API pública como transacciones y cuentas. POST, PUT y DELETE actualizan el estado en memoria durante la navegación; recargar restaura los datos iniciales. Cada app tiene su propia instancia, sin sincronización entre ellas. Los mocks se distribuyen en las apps de esta demo, pero no en el paquete HTTP.

## 7. Escenarios de demo y estados de interfaz

El panel compartido configura escenarios por operación mediante headers que interpreta MSW: demora, error 500, vacío y 404. El timeout usa la configuración real del cliente, no resultados artificiales en los componentes.

Las consultas distinguen carga, éxito, vacío y error, permiten reintentar y abortan internamente al desmontar o cambiar de escenario, sin ofrecer cancelación manual. Las mutaciones deshabilitan controles mientras están pendientes y conservan los datos editados ante un fallo. No se reintentan escrituras automáticamente.

Restablecer el escenario no reinicia el estado del mock. Los handlers comprueban la cancelación tras la demora antes de modificar los datos; esa garantía es exclusiva de la simulación y no implica rollback de operaciones en servidores reales.

El portal ofrece un control general y comunica la selección a los iframes con `postMessage`, usando orígenes explícitos y validación del emisor y del payload. El nombre del iframe identifica la integración y el origen del portal, y se conserva al navegar o recargar una ruta interna. Los consumidores ocultan el control local solo después de recibir una selección válida del portal; abiertos de forma independiente, mantienen su panel. Las opciones y el contrato de estos mensajes viven en `mock-api/scenarios`, nunca en la librería HTTP.

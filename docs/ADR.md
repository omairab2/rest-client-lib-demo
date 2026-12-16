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

**Alternativa considerada:** Interceptores de request/response (ejecutados automáticamente por la librería antes de enviar o después de recibir), que permitirían refrescar un token expirado o leer un token dinámico sin que el consumidor llame `setHeader` cada vez. Se descartó por el mismo motivo: resolvería gestión de sesión, no configuración de encabezados. Agregarlos sería un cambio `MINOR` el día que un consumidor real lo necesite.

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

## 9. Estados de carga como callback, no como store observable

**Decisión:** `runRequest` es una función que recibe un callback y lo invoca dos veces por petición (al empezar y al terminar), sin guardar estado entre llamadas ni exponer `subscribe()`/`getState()`.

```ts
export async function runRequest<T>(
  request: () => Promise<ApiResponse<T>>,
  onStateChange: (state: RequestState<T>) => void
): Promise<void> {
  onStateChange({ data: null, loading: true, error: null });
  try {
    const response = await request();
    onStateChange({ data: response.data, loading: false, error: null });
  } catch (error) {
    onStateChange({ data: null, loading: false, error });
  }
}
```

Quien guarda el estado entre renders y re-renderiza es el framework (`useState` en el adaptador de React), no la librería.

**Por qué:** Con un solo adaptador de framework (React), un store observable con `subscribe()`/`getState()` resolvería una duplicación de lógica —sobre todo la cancelación de peticiones en carrera— que todavía no existe: solo hay un lugar donde esa lógica viviría. Construirlo ahora sería generalizar antes de tener un segundo caso real que lo justifique, con el mismo criterio de la sección 7 (no incluir caché, paginación ni reintentos sin un consumidor real que los necesite).

**Qué se descartó:** Un `RequestStore` en TypeScript puro con `subscribe`/`getState`/`execute`/`abort`, pensado para que cada adaptador de framework (React vía `useSyncExternalStore`, Angular vía `signal()`, Vue vía `ref()`) solo traduzca estado a su reactividad sin reimplementar la cancelación. Se descartó porque, con un único adaptador, no hay una segunda implementación con la que comparar y evitar esa duplicación.

**Cuándo reconsiderarlo:** El punto de quiebre es el día que exista un segundo adaptador de framework real (por ejemplo Angular o Vue). Ahí la cancelación de peticiones en carrera dejaría de resolverse una sola vez (en `useApiRequest`) y empezaría a reimplementarse en cada adaptador, que es exactamente el problema que un store observable evita. Migrar de `runRequest` a un store sería un cambio `MINOR`: agrega una capacidad nueva sin romper a quien ya usa `runRequest`.

## 10. CHANGELOG manual, sin Changesets

**Decisión:** El [`CHANGELOG.md`](../packages/banking-api-client/CHANGELOG.md) se escribe a mano, versión por versión, sin herramientas de automatización como Changesets.

**Por qué:** Changesets resuelve coordinar versiones entre varios paquetes publicables y varios contribuyentes, a partir de archivos que cada desarrollador agrega en su PR. Este repositorio tiene un solo paquete publicable (`banking-api-client`) y un único desarrollador, así que ese problema de coordinación no existe hoy. Agregar Changesets sería incorporar tooling para un problema que este alcance no tiene.

**Qué se descartó:** Changesets (o herramientas equivalentes de versionado automatizado por monorepo, como las usadas por soluciones con varios paquetes `@scope/*` publicables). Se reconsideraría si el proyecto creciera a varios paquetes publicables con contribuyentes distintos — ahí sí resolvería un problema real de coordinación.

## 11. Proceso de deprecación antes de un cambio `MAJOR`

**Decisión:** Ningún elemento de la API pública tiene todavía `@deprecated` en JSDoc, porque el cambio de v1.0 a v1.1 fue aditivo y no rompió nada. El proceso que se aplicaría ante un futuro cambio que sí rompa la API pública:

1. Marcar el elemento con `@deprecated` en JSDoc, indicando su reemplazo.
2. Mantenerlo funcionando durante al menos una versión `MINOR` más, documentado en el `CHANGELOG.md`.
3. Quitarlo recién en el siguiente `MAJOR`.

**Por qué:** Es el mecanismo estándar para dar tiempo a los consumidores de migrar sin que el cambio los rompa sin aviso, consistente con la sección 5 (SemVer manual).

**Evidencia de que la compatibilidad hacia atrás funciona en la práctica:** Cuentas y Movimientos fijan una versión exacta del `.tgz` (no un rango), no una referencia flotante. Por eso Cuentas puede seguir en v1.0.1 mientras Movimientos ya adoptó v1.1.0 — un `MAJOR` futuro no los rompería a ambos a la vez; cada consumidor migra cuando decide actualizar su `.tgz`.

## 12. Distribución vía GitHub Releases, no vía npm

**Decisión:** El paquete se distribuye como `.tgz` adjunto a cada [release de GitHub](https://github.com/omairab2/rest-client-lib-demo/releases), no publicado en el registro de npm.

**Por qué:** El PDF pide una "librería distribuible", no exige un registro específico. GitHub Releases no requiere cuenta ni token para descargar el `.tgz`, y evita depender de una cuenta de npm o de un registro privado de la organización para este alcance.

**Qué se descartó:** Publicar en npm (público) o en un registro privado de la organización. Se reconsideraría si varios equipos externos al repositorio necesitaran instalar la librería con `npm install <paquete>` directamente, sin descargar el archivo manualmente primero.

## 13. JSDoc en toda la API pública

**Decisión:** `HttpClient`, `HttpError`, `runRequest`, `FetchHttpTransport` y los tipos de `types.ts` tienen comentarios JSDoc describiendo qué hace cada método, qué significa cada parámetro y qué `HttpError` puede lanzar cada operación.

**Por qué:** La API pública es pequeña (un cliente con 4 métodos, un error, un helper de estados y un transporte), así que documentarla no requería un esfuerzo grande. `tsup` ya incluye esos comentarios dentro de los `.d.ts` que genera, sin ningún paso de build adicional — el editor de quien instale el paquete muestra esa documentación como tooltip, sin salir del código ni abrir el README.

**Qué se descartó:** Un linter que exija JSDoc en todo el código (como `eslint-plugin-jsdoc`). Se reconsideraría si el equipo creciera y se necesitara forzar que nadie olvide documentar un método público nuevo.

## 14. `tsup` para compilar ESM, CommonJS y tipos

**Decisión:** El build de `banking-api-client` usa `tsup`, que compila a ESM y CommonJS con sus declaraciones de tipos (`.d.ts`/`.d.cts`) en un solo paso.

**Por qué:** `tsup` envuelve `esbuild` para el código y usa el compilador de TypeScript para las declaraciones, así que no hay que configurar manualmente dos builds distintos (uno para cada formato) ni dos generadores de tipos. Es la opción más simple para una librería con un solo punto de entrada (`src/index.ts`) y sin necesidad de *code splitting*.

**Qué se descartó:** Configurar `esbuild` o `rollup` directamente, lo que daría más control fino pero exigiría escribir y mantener esa configuración a mano para un beneficio que esta librería, por su tamaño, no necesita.

## 15. Cuentas y Movimientos como proyectos separados, no un monolito con rutas

**Decisión:** Cuentas (`app-accounts`) y Movimientos (`app-movements`) son dos paquetes Vite independientes, cada uno con su propio `package.json`, su propio build y su propia versión de `banking-api-client` instalada.

**Por qué:** El PDF pide demostrar que "los consumidores deberán utilizar la misma librería como dependencia independiente". Dos proyectos separados, cada uno con su propio `package.json`, es la forma más directa de demostrarlo: cada uno declara su propia dependencia y su propia versión, en vez de compartir un único `package.json` con una sola versión de la librería para toda la demo.

**Qué se descartó:** Una sola aplicación con rutas `/cuentas` y `/movimientos` dentro del mismo proyecto. Habría sido más simple de armar, pero no podría instalar dos versiones distintas de `banking-api-client` a la vez (v1.0.1 para una sección, v1.1.0 para la otra), que es justo la prueba de adopción independiente que demuestra la demo publicada.

## 16. MSW para los servicios REST simulados

**Decisión:** `mock-api` usa [MSW](https://mswjs.io/) (Mock Service Worker) para interceptar las peticiones `fetch` de Cuentas y Movimientos, en vez de levantar un servidor Express o JSON real.

**Por qué:** MSW intercepta a nivel de red (`fetch`), así que el código de la librería y de las apps no sabe que está hablando con un mock — es el mismo camino que seguiría contra una API real. Los mismos handlers sirven tanto para la demo en el navegador (vía Service Worker) como para las pruebas de integración de los consumidores (vía `setupServer`), sin duplicar la definición de los endpoints simulados.

**Qué se descartó:** Un servidor Express o `json-server` real. Hubiera exigido desplegar y mantener un proceso de backend aparte para la demo en GitHub Pages (que es un sitio estático), en vez de servir todo desde el mismo bundle estático.

## 17. React en ambos consumidores

**Decisión:** Cuentas y Movimientos están construidos con React, el mismo framework en los dos.

**Por qué:** El PDF deja la elección de framework libre para los consumidores y aclara explícitamente que "no es necesario utilizar frameworks diferentes". Usar React en ambos evita construir y mantener dos adaptadores de UI (por ejemplo React y Vue) solo para demostrar algo que el enunciado no exige, dejando el foco del tiempo disponible en la librería misma.

**Qué se descartó:** Usar un segundo framework (Angular o Vue) en uno de los consumidores, para demostrar visualmente que la librería es agnóstica. Se descartó porque la independencia de framework ya se demuestra en el diseño del núcleo (sección 1: cero dependencias de UI en `banking-api-client`) y no requiere construir un segundo adaptador para probarse.


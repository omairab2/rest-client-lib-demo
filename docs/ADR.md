# Decisiones arquitectónicas (ADR)

Documento breve con las decisiones de diseño más relevantes de este proyecto y su justificación. El objetivo es que cada decisión sea defendible: por qué se tomó y qué se descartó conscientemente.

## 1. Librería "headless" (agnóstica de framework)

**Decisión:** `http-core` no tiene ninguna dependencia de UI (React, Angular, etc.). Expone una clase `HttpClient` con métodos `get/post/put/delete`, tipados genéricamente, más un helper `runRequest` que estandariza el patrón `{ data, loading, error }` sin acoplarlo a ningún framework.

**Por qué:** El enunciado pide una librería "independiente de frameworks específicos". Si la librería conociera React (hooks, contexto, etc.), un equipo con Angular o Vue no podría reutilizarla sin reescribirla.

**Qué se descartó:** Adaptadores dedicados por framework (ej. `http-core-react`, `http-core-angular`). Para dos consumidores en el mismo framework no aporta valor adicional y sí complejidad de mantenimiento — un hook simple (`useApiRequest`) definido en cada app es suficiente y sigue demostrando que el core es reutilizable sin esa capa extra.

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

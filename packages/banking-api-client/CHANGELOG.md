# Changelog

Todas las versiones de `banking-api-client` se documentan aquí siguiendo [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

### Changed
- Se agregó JSDoc a toda la API pública (`HttpClient`, `HttpError`, `runRequest`, `FetchHttpTransport` y los tipos de `types.ts`). No cambia ningún comportamiento ni firma; el editor ahora muestra esa documentación como tooltip al instalar el `.tgz`.

## [1.1.0]

### Added
- `HttpError.kind` distingue `"http"`, `"network"`, `"timeout"` y `"aborted"`, sin necesidad de inspeccionar `cause`. `statusCode` conserva sus valores anteriores.
- Se exporta el tipo `HttpErrorKind`.

### Changed
- Los mensajes de `HttpError` están en español.

### Fixed
- Las importaciones ESM y CommonJS resuelven sus propias declaraciones de TypeScript.
- Una cancelación o un timeout mientras se lee el cuerpo de la respuesta también se normaliza como `HttpError`.

## [1.0.1]

### Fixed
- Una señal de cancelación que ya estaba cancelada se respetaba solo si no había `timeoutMs`. Ahora la petición se cancela de inmediato en ambos casos, y el listener se elimina al terminar.
- El cliente por defecto deja de añadir `Content-Type: application/json` en peticiones sin body. Un encabezado explícito sigue enviándose y los transportes inyectados conservan los encabezados que recibían.

## [1.0.0] - Versión inicial

### Added
- `HttpClient` con operaciones `get`, `post`, `put`, `delete`, tipadas genéricamente.
- Configuración de `baseURL`, `headers` (incluye soporte para `Authorization`) y `timeoutMs`.
- `setHeader` / `removeHeader` para actualizar headers por defecto en tiempo de ejecución.
- Manejo centralizado de errores vía la clase `HttpError`.
- `HttpTransport` intercambiable, con `FetchHttpTransport` como implementación por defecto.
- `runRequest`, helper agnóstico de framework para el patrón `{ data, loading, error }`.

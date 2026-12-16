# Changelog

Todas las versiones de `banking-api-client` se documentan aquí siguiendo [Semantic Versioning](https://semver.org/lang/es/).

## [1.0.0] - Versión inicial

### Added
- `HttpClient` con operaciones `get`, `post`, `put`, `delete`, tipadas genéricamente.
- Configuración de `baseURL`, `headers` (incluye soporte para `Authorization`) y `timeoutMs`.
- `setHeader` / `removeHeader` para actualizar headers por defecto en tiempo de ejecución.
- Manejo centralizado de errores vía la clase `HttpError`.
- `HttpTransport` intercambiable, con `FetchHttpTransport` como implementación por defecto.
- `runRequest`, helper agnóstico de framework para el patrón `{ data, loading, error }`.

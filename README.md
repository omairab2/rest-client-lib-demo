# rest-client-lib-demo

Monorepo con una librería TypeScript (`http-core`) para el consumo estandarizado de servicios REST — operaciones HTTP tipadas, manejo centralizado de errores y estados de carga — y dos aplicaciones React independientes que la consumen como dependencia de workspace, sin duplicar lógica entre ellas.

## Contexto

Ejercicio de arquitectura "frontend platform engineering": simula el caso de múltiples equipos de un mismo producto implementando capacidades comunes de forma independiente, y propone una librería compartida como solución.

## Estructura

```
packages/
├── http-core/        # Librería compartida: HttpClient, HttpError, estados de carga
├── app-accounts/      # Consumidor A — Cuentas: listado, detalle, loading/error
└── app-movements/     # Consumidor B — Movimientos: listado, detalle, registro (POST)
```

Ambas apps usan la **misma** API pública ([JSONPlaceholder](https://jsonplaceholder.typicode.com)) a modo de "servicio REST simulado", cada una definiendo sus propios tipos de dominio (`Account`, `Movement`) sobre los métodos genéricos de `http-core`. La librería en sí no conoce ninguno de esos dominios.

## Ejecución rápida

Requiere Node.js ≥ 18 y pnpm:

```bash
pnpm install
pnpm --filter http-core build

pnpm dev:accounts     # http://localhost:5173 (o el puerto que indique Vite)
pnpm dev:movements    # puerto distinto, en otra terminal
```

### Pruebas

```bash
pnpm test             # pruebas de http-core (unitarias + integración real contra JSONPlaceholder)
pnpm --filter app-accounts test
pnpm --filter app-movements test
```

### Build de producción

```bash
pnpm build             # librería (dist/ con ESM + CJS + .d.ts)
pnpm build:accounts
pnpm build:movements
```

## Decisiones arquitectónicas

Ver [docs/ADR.md](./docs/ADR.md) para el detalle y la justificación de cada decisión. Resumen:

- **Librería headless:** `http-core` no depende de ningún framework de UI — cualquier equipo (React, Angular, Vue) puede adoptarla.
- **Transporte intercambiable:** `HttpTransport` permite testear sin red real y cambiar la implementación sin afectar la API pública.
- **Errores normalizados:** toda falla (red, timeout, HTTP no-2xx) se envuelve en una única clase `HttpError`.
- **Headers configurables:** incluye el caso de `Authorization`, dejando la gestión de sesión/tokens fuera del alcance del cliente HTTP (ver ADR #4).

## Versionamiento y evolución

`http-core` sigue [Semantic Versioning](https://semver.org/lang/es/): cambios aditivos y retrocompatibles como `MINOR`, cualquier cambio que rompa la API pública como `MAJOR`. Ver [CHANGELOG.md](./packages/http-core/CHANGELOG.md).

## CI/CD

[.github/workflows/ci.yml](./.github/workflows/ci.yml) ejecuta en cada push/PR: typecheck, lint, tests (unitarios + integración) y build de los tres paquetes, además de generar el paquete distribuible de `http-core` (`pnpm pack`) como artifact.

## Documentación por paquete

- [packages/http-core/README.md](./packages/http-core/README.md) — instalación, uso y ejemplos de la librería.


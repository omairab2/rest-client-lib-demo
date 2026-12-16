# rest-client-lib-demo

Monorepo con una librería TypeScript (`banking-api-client`) para el consumo estandarizado de servicios REST — operaciones HTTP tipadas, manejo centralizado de errores y estados de carga — y dos aplicaciones React independientes que la consumen como dependencia de workspace, sin duplicar lógica entre ellas.

## Contexto

Ejercicio de arquitectura "frontend platform engineering": simula el caso de múltiples equipos de un mismo producto implementando capacidades comunes de forma independiente, y propone una librería compartida como solución.

[Abrir la demo de la librería](https://omairab2.github.io/rest-client-lib-demo/). El portal reúne los dos ejemplos interactivos; no necesita un backend ni una cuenta bancaria.

## Estructura

```
packages/
├── banking-api-client/        # Librería compartida: HttpClient, HttpError, estados de carga
├── mock-api/         # MSW: endpoints bancarios y datos ficticios en memoria
├── app-accounts/      # Consumidor A — Cuentas: listado, detalle, loading/error
├── app-movements/    # Consumidor B — Movimientos: listado, detalle, registro (POST)
├── demo-ui/          # Estados visuales compartidos por los consumidores
└── app-portal/       # Portal que muestra ambos consumidores en paneles
```

Ambas apps utilizan `banking-api-client` para enviar peticiones a `/api`. El paquete `mock-api` activa MSW antes de renderizar cada aplicación e intercepta esas peticiones, sin servidor adicional ni API pública. La librería HTTP sigue siendo genérica: no depende de MSW ni de los contratos bancarios.

Los movimientos registrados, editados y eliminados se conservan **en memoria mientras se navega dentro de la aplicación**. Al recargar se restauran los datos iniciales. Cada consumidor tiene su propia instancia: compartir el paquete no sincroniza el estado entre pestañas ni aplicaciones.

Los mocks están activos también en el build publicado, intencionalmente para esta demo. Un producto real sustituiría ese arranque y la URL base por un backend real.

### Endpoints simulados

| Método | Ruta | Comportamiento |
|---|---|---|
| GET | `/api/accounts`, `/api/accounts/:id` | Cuentas, números enmascarados y saldos ficticios |
| GET | `/api/movement-types` | Catálogo del selector |
| GET | `/api/movements`, `/api/movements/:id` | Listado y detalle |
| POST | `/api/movements` | Registro con respuesta 201 |
| PUT | `/api/movements/:id` | Edición desde la fila |
| DELETE | `/api/movements/:id` | Eliminación confirmada, respuesta 204 |

Los recursos inexistentes devuelven 404 y los movimientos inválidos 400. Para pruebas controladas se admiten `?fail=true` (error 500) y `?delay=2000` (demora en milisegundos, máximo 5000); sin parámetros hay una demora de 200 ms. Las pruebas de integración de Movimientos verifican estos escenarios con el cliente real y MSW en Node.

Cada listado muestra los tres registros de ejemplo devueltos por una sola petición.

## Ejecución rápida

Requiere Node.js 24 y pnpm 11:

```bash
pnpm install
pnpm dev              # construye la librería y levanta portal y consumidores
```

Abre **http://localhost:4410** para ver ambas aplicaciones. En móvil se muestran una debajo de la otra. El portal usa iframes: los consumidores siguen siendo aplicaciones independientes y deben estar ejecutándose en los puertos 4210 y 4310. Para ejecutarlos por separado:

```bash
pnpm --filter banking-api-client build
pnpm dev:accounts     # http://localhost:4210
pnpm dev:movements    # en otra terminal
```

`dev:accounts` y `dev:movements` usan los puertos 4210 y 4310, respectivamente.

Para publicar el portal, despliega primero ambos consumidores y define `VITE_ACCOUNTS_URL` y `VITE_MOVEMENTS_URL` con sus URL públicas **antes de compilar** el portal. Los servidores deben permitir que el portal los inserte en iframes mediante sus políticas `Content-Security-Policy` y `X-Frame-Options`. El portal es una composición de aplicaciones independientes, no una arquitectura de microfrontends.

### Pruebas

```bash
pnpm test             # pruebas de banking-api-client (unitarias + integración real contra JSONPlaceholder)
pnpm --filter app-accounts test
pnpm --filter app-movements test
```

Las pruebas de los consumidores no dependen de Internet. Las pruebas de integración heredadas de `banking-api-client` todavía consultan JSONPlaceholder, por separado de la demo bancaria.

### Escenarios interactivos

El portal incluye un único panel desplegable **Escenarios de demo** que controla ambos consumidores. Al abrir una app por separado, conserva su propio panel:

| Escenario | Comportamiento |
|---|---|
| Normal · 200, respuesta lenta · 200 | Respuesta habitual o demorada, con CRUD en memoria |
| Lista vacía · 200 | Listado sin resultados, sin borrar datos |
| 400, 401, 403, 405, 408, 409, 415, 422 y 429 | El servicio responde ese código sin modificar datos |
| No encontrado · 404 | Error 404 al abrir un detalle, sin eliminar el registro |
| 500, 502, 503 y 504 | Errores de servidor, con reintento y sin perder el formulario |
| Tiempo de espera del cliente | Timeout real a los 600 ms; no hay código HTTP porque no llega respuesta |

**Aplicar a** permite elegir Consultas, Registrar, Editar o Eliminar. En el portal, las consultas afectan a ambas apps; las escrituras solo a Movimientos. Así se pueden probar fallos de POST/PUT/DELETE sin impedir que carguen el listado o los tipos del formulario. Vacío y 404 solo se aplican a consultas.

Las consultas muestran el estado de carga y permiten reintentar ante un error. Al salir de una pantalla o cambiar de escenario, se abortan internamente las peticiones pendientes y se ignoran las respuestas tardías; no hay cancelación manual.

Los escenarios permanecen activos al navegar. **Restablecer escenario** vuelve al comportamiento normal sin reiniciar los datos; recargar la app reinicia ambos. Para recuperar una operación fallida, restablece el escenario y vuelve a enviarla; se conservan los campos del formulario. No hay reintentos automáticos de escrituras.

Los controles solo configuran peticiones de esta demo: MSW interpreta el header `X-Demo-Scenario`; `banking-api-client` no conoce los escenarios. El adaptador React y los mensajes accesibles compartidos viven en `demo-ui`.

`demo-ui` también unifica la cabecera de las apps, los skeletons y los mensajes de error con reintento. Los consumidores conservan sus pantallas y lógica de dominio; comparten el estilo visual y los estados de petición, no una dependencia entre aplicaciones.

La presentación toma como referencia los colores de [Vía BCP](https://www.viabcp.com/tarjetas/tarjeta-respaldo): azul `#002A8D` y naranja `#FF7800`. La tipografía es **Nunito Sans**, una alternativa libre distribuida localmente mediante Fontsource bajo SIL Open Font License 1.1. No se muestra la licencia en la interfaz. No se incluye la fuente Flexo ni el logotipo oficial. Para permitir texto blanco legible, los botones principales usan una variante naranja más oscura (`#BF4F00`); guardar usa azul y confirmar eliminación usa rojo. Esta es una demo técnica no oficial, no un canal bancario.

Los mocks evitan aplicar escrituras abortadas durante la demora. En un backend real, un timeout o una cancelación **no garantiza** que el servidor no haya procesado una escritura: antes de reintentar hay que comprobar su resultado y, cuando corresponda, usar idempotencia.

### Build de producción

```bash
pnpm build             # librería (dist/ con ESM + CJS + .d.ts)
pnpm build:accounts
pnpm build:movements
pnpm build:portal
```

## Decisiones arquitectónicas

Ver [docs/ADR.md](./docs/ADR.md) para el detalle y la justificación de cada decisión. Resumen:

- **Librería headless:** `banking-api-client` no depende de ningún framework de UI — cualquier equipo (React, Angular, Vue) puede adoptarla.
- **Transporte intercambiable:** `HttpTransport` permite testear sin red real y cambiar la implementación sin afectar la API pública.
- **Errores normalizados:** toda falla (red, timeout, HTTP no-2xx) se envuelve en una única clase `HttpError`.
- **Headers configurables:** incluye el caso de `Authorization`, dejando la gestión de sesión/tokens fuera del alcance del cliente HTTP (ver ADR #4).

## Versionamiento y evolución

`banking-api-client` sigue [Semantic Versioning](https://semver.org/lang/es/): cambios aditivos y retrocompatibles como `MINOR`, cualquier cambio que rompa la API pública como `MAJOR`. Ver [CHANGELOG.md](./packages/banking-api-client/CHANGELOG.md).

## CI/CD

[.github/workflows/ci.yml](./.github/workflows/ci.yml) ejecuta en cada push/PR: typecheck, lint, tests (unitarios + integración) y build de los tres paquetes, además de generar el paquete distribuible de `banking-api-client` (`pnpm pack`) como artifact.

Los pushes a `main` también publican un único sitio en GitHub Pages después de que pasen las pruebas. Los dos consumidores viven en las subcarpetas `cuentas/` y `movimientos/`, con rutas de detalle mediante `#` y un service worker de MSW por subcarpeta. El despliegue no publica la librería en npm.

## Documentación por paquete

- [packages/banking-api-client/README.md](./packages/banking-api-client/README.md) — instalación, uso y ejemplos de la librería.


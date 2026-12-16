# banking-api-client

Cliente HTTP reutilizable para aplicaciones web en TypeScript. `banking-api-client` estandariza cómo se hacen las peticiones REST y se manejan los errores y los estados de carga, sin depender de un framework ni de un dominio de negocio.

**[Descargar la librería (.tgz)](https://github.com/omairab2/rest-client-lib-demo/releases/latest)** · **[Abrir la demo en el navegador](https://omairab2.github.io/rest-client-lib-demo/)**

## Qué ofrece

- **Peticiones REST tipadas** con `GET`, `POST`, `PUT` y `DELETE`. Cada respuesta incluye los datos, el código HTTP y los encabezados.
- **Configuración compartida** de URL base, encabezados y tiempo límite, con opciones por petición y soporte para `AbortSignal`.
- **Errores normalizados** con `HttpError`. La librería identifica el fallo; cada aplicación decide qué mensaje mostrar y cómo recuperarse.
- **Estados de carga reutilizables** con `runRequest`, sin importar React ni otro framework de UI.

## Ventajas para los equipos

- **Menos código duplicado:** la configuración HTTP, la normalización de errores y el ciclo de carga se mantienen una vez, en lugar de reimplementarlos en cada app.
- **Un contrato común sin imponer la interfaz:** dos apps pueden recibir el mismo `503` y decidir distinto: ofrecer reintentar una consulta o conservar un formulario sin reenviarlo.
- **Pruebas más simples:** un transporte intercambiable permite probar el cliente sin depender de una red real.
- **Adopción independiente:** cada equipo instala el mismo paquete y actualiza su versión a su ritmo, sin tener que cambiar de framework.

## Instalación y uso

Descarga el `.tgz` de la [release pública](https://github.com/omairab2/rest-client-lib-demo/releases/latest) e instálalo con el gestor de paquetes que ya use tu proyecto:

```bash
npm install ./banking-api-client-1.1.1.tgz
# o: pnpm add ./banking-api-client-1.1.1.tgz
# o: yarn add ./banking-api-client-1.1.1.tgz
```

```ts
import { HttpClient } from "banking-api-client";

const client = new HttpClient({ baseURL: "https://api.example.com" });
const { data } = await client.get<{ id: number; name: string }[]>("/products");
```

El paquete incluye ESM, CommonJS y declaraciones de TypeScript. No está publicado en npm. La [documentación de la librería](./packages/banking-api-client/README.md) explica también cómo generar el paquete localmente y cómo integrar `HttpError` y `runRequest`.

## Decisiones arquitectónicas

Ver [docs/ADR.md](./docs/ADR.md) para el detalle y la justificación de cada decisión. Resumen:

- **Librería headless:** `banking-api-client` no depende de ningún framework de UI — cualquier equipo (React, Angular, Vue) puede adoptarla.
- **Transporte intercambiable:** `HttpTransport` permite testear sin red real y cambiar la implementación sin afectar la API pública.
- **Errores normalizados:** el transporte por defecto presenta errores de red, timeout, cancelación y respuestas HTTP no exitosas como `HttpError`, con un `kind` que identifica cada caso.
- **Headers configurables:** incluye el caso de `Authorization`, dejando la gestión de sesión/tokens fuera del alcance del cliente HTTP (ver ADR #4).

## Tecnologías de la librería

- **TypeScript 5.9.3** define el cliente y sus contratos tipados.
- **ES2020** es el objetivo de compilación; `tsup 8.5.1` genera los paquetes **ESM** y **CommonJS** con declaraciones de tipos.
- **Vitest 5.1.2** ejecuta las pruebas y **ESLint 9.39.5** revisa el código. Estas herramientas son de desarrollo, no dependencias en tiempo de ejecución.
- En ejecución, la librería no tiene dependencias de terceros: usa `fetch` y `AbortController` del entorno o permite inyectar un transporte propio.

Las versiones de TypeScript, tsup, Vitest y ESLint son las resueltas en el lockfile del repositorio. Para desarrollar el monorepo se utiliza **Node.js 24** y **pnpm 11.3.0**; esto no obliga a los proyectos consumidores a utilizar esas herramientas. El `.tgz` se verificó localmente con consumidores TypeScript ESM y CommonJS en Node.js 22 y 24.

## Versionamiento y evolución

`banking-api-client` sigue [Semantic Versioning](https://semver.org/lang/es/): cambios aditivos y retrocompatibles como `MINOR`, cualquier cambio que rompa la API pública como `MAJOR`. Ver [CHANGELOG.md](./packages/banking-api-client/CHANGELOG.md).

## Pruebas y automatización

Este repositorio usa **pnpm** por sus workspaces y su lockfile; para trabajar en él necesitas Node.js 24 y pnpm 11. Los proyectos que consumen la librería pueden usar su propio gestor de paquetes. En Node.js, el transporte por defecto requiere `fetch` global, disponible desde Node.js 18 sin habilitar flags. Desde la raíz:

```bash
pnpm install
pnpm test    # pruebas unitarias e integración de la librería
pnpm build   # genera ESM, CommonJS y declaraciones de TypeScript
```

Las pruebas de integración de la librería levantan un servidor HTTP local, sin depender de APIs externas. Los consumidores de ejemplo se prueban por separado con MSW.

[GitHub Actions](./.github/workflows/ci.yml) comprueba tipos, lint y pruebas de la librería, valida los ejemplos y genera el paquete distribuible con `pnpm pack`. El `.tgz` queda disponible como artefacto descargable.

## Demo de integración

**[Probar la demo publicada](https://omairab2.github.io/rest-client-lib-demo/)**. No requiere instalación ni un backend.

- **Cuentas** muestra consultas, detalle, carga y errores. **Movimientos** añade registro, edición y eliminación simulados.
- Cuentas instala su cliente HTTP desde el `.tgz` de la [release v1.1.1](https://github.com/omairab2/rest-client-lib-demo/releases/tag/v1.1.1) y Movimientos desde el de la [v1.1.0](https://github.com/omairab2/rest-client-lib-demo/releases/tag/v1.1.0). Así cada consumidor adopta una versión a su ritmo. El adaptador compartido de estados usa la dependencia del workspace.
- Para ver un error, elige **No encontrado · 404** en **Escenarios de demo** y abre el detalle de una cuenta: el listado sigue disponible y Cuentas muestra «Esta cuenta no existe (código 404)». Usa **Restablecer escenario** para volver al modo normal sin borrar los datos.
- El portal, la interfaz React y la API simulada con MSW se incluyen **solo como ejemplos de integración**. No forman parte del paquete instalable. Los cambios sobre los datos ficticios se mantienen en memoria y se pierden al recargar.

Para ejecutar los ejemplos en local, usa `pnpm dev` después de instalar dependencias y abre `http://localhost:4410`. GitHub Actions publica el portal y ambos ejemplos como un solo sitio en GitHub Pages al pasar las verificaciones en `main`.

La demo usa **Nunito Sans**, distribuida localmente mediante Fontsource bajo SIL Open Font License 1.1.

## Autoría y licencia

Desarrollado por **Omaira Berroterán**, Software Engineer · [omairabb2@gmail.com](mailto:omairabb2@gmail.com) · [LinkedIn](https://www.linkedin.com/in/omaira-berroteran-413345120).

El proyecto se desarrolló con asistencia de **GitHub Copilot**. El diseño, las decisiones técnicas y la revisión del código son de la autora.

Es un **proyecto de demostración** creado con fines educativos y de portafolio:

- Los datos, cuentas y movimientos son **ficticios** y no se ejecutan operaciones reales.
- No está afiliado, patrocinado ni respaldado por ninguna entidad bancaria o empresa.
- Se ofrece «tal cual», sin garantías ni soporte. Antes de usarlo en producción, evalúa por tu cuenta su seguridad y su idoneidad.

El código se distribuye bajo la [licencia MIT](./LICENSE): puedes usarlo, copiarlo, modificarlo y distribuirlo libremente, incluso con fines comerciales, siempre que conserves el aviso de copyright y de licencia.


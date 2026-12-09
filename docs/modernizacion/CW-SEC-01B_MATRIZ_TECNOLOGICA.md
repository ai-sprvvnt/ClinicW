# CW-SEC-01B — Matriz tecnológica y reconciliación npm

**Consulta:** 2026-12-04.\
**Lock auditado:** SHA-256 `5bac88695b458b1771a319e495444ad17e1c139112f2115e13fb15d60bc717a8`.\
**Runtime de consulta:** Node `v22.21.0`, npm `10.9.4`.\
**Instalación local:** no hay `node_modules`; las versiones resueltas se leen del lockfile, no se afirman como instaladas.

## 1. Evidencia reproducible

Directorio local y exclusivo fuera del repositorio: `%TEMP%\ClinicWise-CW-SEC-01B1-20261204\evidence`. La caché npm está separada en `%TEMP%\ClinicWise-CW-SEC-01B1-20261204\npm-cache`; antes de crearla se comprobó que esa ruta no existía. No contiene caché de otros proyectos. Todos los comandos npm recibieron `--cache` explícito; no se alteraron `.npmrc`, configuración global, PATH ni permisos.

| Archivo | Comando/alcance | Código | Validación |
|---|---|---:|---|
| `npm-audit-full.json` | `npm.cmd audit --json --cache <caché exclusiva>` | 1 | JSON completo y parseable; código 1 por findings |
| `npm-audit-production.json` | `npm.cmd audit --omit=dev --json --cache <caché exclusiva>` | 1 | JSON completo y parseable; código 1 por findings |
| `npm-outdated.json` | `npm.cmd outdated --json --cache <caché exclusiva>` | 1 | JSON completo y parseable; código 1 porque hay actualizaciones disponibles |
| `npm-view-index.json` y subdirectorio `npm-view/` | 86 consultas a versiones candidatas, `engines`, peers, dependencias y dist-tags | 0 | Todas las 86 consultas devolvieron JSON válido |
| `audit-reconciliation.json` | Derivado local de los JSON, manifiestos y lock; incluye paquetes, advisories, versiones resueltas y cadenas | n/a | JSON válido y regenerable con `build-reconciliation.js` |

La captura transmite al registro npm nombres/versiones/rangos de dependencias del árbol para la auditoría; `npm outdated`/`npm view` transmiten identificadores de paquetes y versiones consultadas. No se transmitió código fuente, `.env`, credenciales ni datos clínicos. No se consultó GitHub privado ni Gemini. Los hashes SHA-256 de cada archivo de evidencia están en `evidence-sha256.txt`; el hash del propio manifiesto está en `evidence-sha256.txt.sha256`. Los JSON npm se guardaron tal como PowerShell redirigió stdout (UTF-16LE con BOM); el índice y reportes derivados son UTF-8.

El primer intento con caché temporal dentro del sandbox quedó sin salida y se detuvo. La repetición aprobada fuera del sandbox usando exactamente la misma ruta temporal terminó; los resultados anteriores de otros intentos no se consideran evidencia exitosa. No se cambiaron permisos del sistema ni se ejecutó Orca como administrador.

## 2. Reconciliación por paquete y advisory

| Captura | Entradas vulnerables de paquete | Críticas | Altas | Moderadas | IDs GHSA únicos |
|---|---:|---:|---:|---:|---:|
| CW-H25, registro histórico de recuperación | 51 | 5 | 16 | 30 | No consta en el registro histórico |
| CW-SEC-01A, informe recibido | 78 total; 63 en producción | 9 producción | 27 producción | 27 producción | No se entregaron JSON originales |
| CW-SEC-01B1, `npm audit` actual | 51 | 5 | 16 | 30 | 114 total |
| CW-SEC-01B1, `npm audit --omit=dev` | 45 | 5 | 15 | 25 | 109 producción |

El lockfile y su hash no cambiaron entre auditorías. B1 identifica advisories concretos y rutas, pero no puede determinar qué entradas aparecen/desaparecen frente al resultado 01A sin el JSON de 01A, su npm/runtime, fecha exacta y árbol enviado. Los totales no se usan como sustituto de esa conciliación. En el detalle B1 `audit-reconciliation.json`, cada registro incluye GHSA/CVE disponible, severidad, rango afectado, paquete/versiones resueltas, `fixAvailable`, rutas de lock y cadenas desde dependencia directa de producción/desarrollo.

### Hallazgos de mayor prioridad en el lock actual

| Paquete resuelto | Severidad npm | Ruta principal / entorno | Advisory/rango relevante | Aplicabilidad a ClinicWise y propuesta |
|---|---|---|---|---|
| `next@15.5.14` | Crítica | Directa, producción | 31 GHSA en la captura; rangos distintos. Ejemplos: `GHSA-q4gf-8mx6-v5v3` `<15.5.15`; `GHSA-2xp9-vwfh-vxw4` `<15.5.24`; `GHSA-2464-fhr4-w9xw` `<=15.5.27`; `GHSA-p3m5-59mp-jv5r` `<=15.5.27`; `GHSA-7qx7-33qx-rqx2`, `GHSA-f3mh-rxg3-f5g2` y `GHSA-pc58-hwjq-p385` `<=15.5.28`. | Confirmado que la aplicación usa App Router, Server Action bajo `src/ai`, route handlers y `next/image`. RSC/DoS es potencialmente aplicable. El RCE de optimización depende de formato/config/runtime; `remotePatterns` permite HTTPS en hosts configurados y Sharp está en el lock, pero `dangerouslyAllowSVG` no está habilitado explícitamente. Target D4 `16.5.0`; fallback solo si hay bloqueo: `15.5.29`. [Avisos Next](https://github.com/vercel/next.js/security/advisories). |
| `sharp@0.34.5` | Alta | Transitiva vía Next, producción | `GHSA-f88m-g3jw-g9cj` `<0.35.0`; `GHSA-rgj7-g3m4-5g8c` `<0.35.4`; `GHSA-wq5f-xc86-pv6w` `<0.35.5` (CVE-2026-96889/libvips/librsvg). | Next usa `next/image`; revisar fuente/formato de entradas y builds de Windows/Linux. Candidato estable `0.35.6`, engines Node `>=20.9`. |
| `cross-spawn@7.0.6` | Crítica | Transitiva vía `patch-package` (declarado en producción) y herramientas | `GHSA-ghv9-86vm-4v8m` crítico, command injection en Windows; `GHSA-m6qr-m48x-3xhh` alto. Rango vulnerable 7.0.0–7.0.6. | Alcance productivo inflado por `patch-package` en `dependencies`. No se hallaron patches/scripts que lo usen; evaluar su eliminación o reclasificación en C2. Si se conserva, `7.1.2` es candidato compatible con rama 7; el dist-tag `7x` apunta a 7.1.2. No asumir que `cross-spawn@8` entra en el rango padre. |
| `handlebars@4.7.8` | Crítica | Transitiva en la cadena Genkit → dotprompt, producción | 11 IDs GHSA en JSON; rangos hasta `4.7.9` inclusive. | Cadena relacionada con D1; el candidato estable consultado es `4.7.10`, pero la baja efectiva se medirá al regenerar el grafo tras C2. |
| `protobufjs@7.5.4` | Crítica | Genkit → OpenTelemetry/gRPC → proto-loader, producción | 12 IDs, incluido `GHSA-xq3m-2v4x-88gg` (arbitrary code execution, `<7.5.5`); varios advisories afectan hasta `7.6.4`. | Cadena de Genkit, no actualizar con override aislado. `7.6.6` es candidato de la línea `latest-7`, pero D1 puede retirar la cadena completa. |
| `proxy-addr@2.0.7` | Crítica | Genkit → Express → proxy-addr, producción | `GHSA-jqcg-44mw-7w3h`, rango `<2.0.8`. | Candidato corregido `2.0.8`; eliminaría la cadena solo si no queda otro padre después de C2. |
| `postcss@8.4.31`, `8.5.2` | Alta | Next → PostCSS en producción; PostCSS raíz también es dev | Cuatro advisories; el más reciente `GHSA-fxqj-rqcc-2cmp` alcanza `<=8.5.22`; los demás incluyen disclosure/path traversal. | `8.5.22` no es corregido. Target verificado `8.5.34`. Actualizar padre y raíz de forma compatible; no override sin prueba. |
| `zod@3.25.76` | Alta | Directa de producción; también Genkit → core/next | `GHSA-mrhx-c7xc-m3w5`, `<4.6.6`, agotamiento de memoria. | Compartida: `src/components/booking-modal.tsx` importa Zod para validación del formulario. No desaparece al retirar Genkit. Target candidato `4.6.7`; resolver cambios de Zod v4 y probar `@hookform/resolvers@7.0.10` (peer Zod `^3.25 || ^4`). |
| `lodash@4.17.23` / Recharts | Alta | Recharts → lodash, producción | `GHSA-r5fr-rjxr-66jc`, `GHSA-f23m-r3pf-42rh`, rango hasta 4.17.23. | `recharts@2.15.4` es target de bajo impacto; Recharts 3.11.3 es major y se difiere. `lodash@4.18.1` verificado. |
| `fast-uri@3.1.0` | Alta | Genkit → AJV/fast-uri, producción | 12 IDs; rango vulnerable 3.0.0–3.1.8. | Candidato estable de rama 3 `3.1.9`; parent Genkit debe decidirse primero. |
| `body-parser@1.20.4` | Alta | Genkit → Express/body-parser, producción | `GHSA-v422-hmwv-36x6`, `GHSA-27r3-jxmh-p828`; vulnerable `<=1.20.8`. | Si la cadena permanece, candidato 4.x compatible Express o `body-parser@1.20.9` para rama 1; el resultado view marca `latest-1.x=1.20.9`. |

Otros findings de prioridad menor/moderada y de desarrollo (brace-expansion en ESLint, js-yaml, glob/minimatch, nanoid/PostCSS, source-map-js, tmp, qs, OpenTelemetry/gRPC, entre otros) están enumerados paquete por paquete con todas las IDs/rangos en `audit-reconciliation.json`. Actualizar responsables de la cadena; no proponer overrides en bloque. Paquetes en desarrollo no son automáticamente inocuos: `cross-spawn` entra al resultado de producción por cómo está clasificado `patch-package`.

## 3. Node, npm y soporte

| Componente | Actual observado/resuelto | Objetivo verificado | Soporte/compatibilidad y condición |
|---|---|---|---|
| Node.js | Host `22.21.0` (LTS) | `24.22.3` LTS, Windows x64 portable | Línea 24 LTS hasta abril de 2028. Next 16 exige Node `>=20.9`; Prisma 7 acepta `^24.0.0`. 22 es alternativa de transición, con horizonte hasta abril de 2027. |
| npm | Host `10.9.4` | `11.19.1` incluido con Node 24.22.3 | Mantener pareja exacta Node/npm y revalidar con el ZIP antes de uso. Lock v3 soportado. |
| Node ZIP x64 | No descargado | `node-v24.22.3-win-x64.zip` | Publicado por nodejs.org; SHA-256 `e612af99f626ab415ea225af6bce5c971feb448cb5cae250bb1c3fa50c5f7d9f`; verificar firma PGP del archivo SHASUMS oficial y hash del ZIP antes de futura descarga. |
| Next | Declarada `^15.5.14`, lock `15.5.14` | `16.5.0` | Registry metadata: engines `>=20.9`; peers React/DOM `^18.2 || ^19`. Next 15 recibe security fixes solo hasta 2027-01-31; Next 16 Active LTS. |
| React / React DOM | `19.2.1` / `19.2.1` | `19.3.1` / `19.3.1` | React DOM peer exacto `react ^19.3.1`; Next 16 peers aceptan ambos. Mantenerlos alineados. |
| Sharp | `0.34.5` transitivo | `0.35.6` | engines `>=20.9`; corregido sobre el último rango auditado. Revisar binarios/plataformas. |
| Prisma CLI / Client | `5.22.0` / `5.22.0` | `7.10.1` / `7.10.1` | Prisma 7 soporta Node `^20.19 || ^22.12 || >=24`; TS `>=5.4`, recomienda 5.9. Prisma 6 está unsupported desde 2026-11-19; Prisma 8 aún RC y excluido. |
| Adapter / pg | No están declarados ahora | `@prisma/adapter-pg@7.10.1`, `pg@8.23.1` | Adapter depende de pg `^8.16.3`; pg 8.23.1 satisface ese rango. Pool, SSL y conexión se deben probar en C4. |
| PostgreSQL | Compose dice `postgres:16-alpine`, sin digest | `16.16` major 16 | Actual minor y soportado hasta 2028-11-09; release oficial 2026-11-12. Fijar tag + digest del registry oficial en C0; no se consultó daemon ni se descargó imagen. |
| TypeScript | `5.7.3` | `5.9.3` | ESLint config Next 16 peer TS `>=4.8.4 <6.1`; Prisma 7 pide `>=5.4`. Compatible por rangos. |
| ESLint / config | `8.57.0` / `eslint-config-next 15.5.9` | `9.39.5` / `eslint-config-next 16.5.0` | ESLint 8 fuera de soporte; Next config requiere ESLint `>=9` y TS `<6.1`. Migrar configuración y ejecutar lint en C3/C6. |
| Zod / RHF / resolvers | `3.25.76` / `7.54.2` / `4.1.3` | `4.6.7` / `7.92.0` / `7.0.10` | Resolver peers admite Zod 3 o 4 y RHF `^7.55`; pruebas de schemas obligatorias. |
| Tailwind / PostCSS | `3.4.17` / `8.5.2` | `3.4.17` / `8.5.34` | Mantener Tailwind 3 por D6. PostCSS 8.5.34 supera el rango vulnerable `<=8.5.22`; Tailwind 4 se difiere. |

Fuentes oficiales con consulta 2026-12-04: [Node releases y soporte](https://nodejs.org/en/about/previous-releases), [archive Node 24.22.3](https://nodejs.org/en/download/archive/v24.22.3), [Next LTS](https://nextjs.org/support-policy), [Next 16 migration](https://nextjs.org/docs/app/guides/upgrading/version-16), [Prisma 7 system requirements](https://www.prisma.io/docs/orm/v7/reference/system-requirements), [Prisma 7 upgrade](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7), [Prisma support](https://www.prisma.io/docs/versioning-and-support), [PostgreSQL support](https://www.postgresql.org/support/versioning/), [PG 16.16 release](https://www.postgresql.org/docs/release/16.16/), [ESLint support](https://eslint.org/version-support).

## 4. Inventario de dependencias directas

Las 43 directas de producción y 10 de desarrollo quedan con campo declarado, resuelto, wanted/latest y scope en `audit-reconciliation.json.directInventory`. Objetivos siguientes son candidatos, no aprobaciones de actualización:

| Scope | Paquetes resueltos → candidato / decisión |
|---|---|
| Producción — Genkit | `genkit@1.16.1`, `@genkit-ai/google-genai@1.16.1`, `@genkit-ai/next@1.16.1` → retirar durante C2 (D1). |
| Producción — Prisma | `@prisma/client@5.22.0` → `7.10.1` durante C4. |
| Producción — formularios/validación | `@hookform/resolvers@4.1.3` → `7.0.10`; `react-hook-form@7.54.2` → `7.92.0`; `zod@3.25.76` → `4.6.7` (C5/C6). |
| Producción — base UI Radix | accordion `1.2.3→1.3.1`; alert-dialog `1.1.6→1.2.1`; avatar `1.1.3→1.3.1`; checkbox `1.1.4→1.4.1`; collapsible `1.1.11→1.2.1`; dialog `1.1.15→1.3.1`; dropdown-menu `2.1.6→2.2.1`; label `1.2.2→2.1.17`; menubar `1.1.6→1.2.1`; popover `1.1.6→1.3.1`; progress `1.1.2→1.2.1`; radio-group `1.2.3→1.5.1`; scroll-area `1.2.3→1.4.0`; select `2.1.6→2.4.1`; separator `1.1.2→1.2.0`; slider `1.2.3→1.6.1`; slot `1.2.3→1.5.0`; switch `1.1.3→1.4.1`; tabs `1.1.3→1.2.1`; toast `1.2.6→1.3.1`; tooltip `1.1.8→1.4.1`. Actual peers consultados; agrupar C6 y comprobar navegador. |
| Producción — componentes | `bcryptjs@2.4.3→3.0.3` (hashes/pruebas auth); `date-fns@3.6.0→4.4.0` (major, prueba calendarios); `react-day-picker@9.11.3→9.14.0` (conservar v9; latest v10 deferred); `recharts@2.15.1→2.15.4` (patch, no major 3); `lucide-react@0.475.0` conservar por ahora (latest 1.87.0 es major); `embla-carousel-react@8.6.0`, `class-variance-authority@0.7.1`, `clsx@2.1.1`, `tailwindcss-animate@1.0.7` conservar; `tailwind-merge@3.0.1→3.7.3`; `dotenv@16.5.0→16.6.1`. |
| Producción — framework | `next@15.5.14→16.5.0`; `react@19.2.1` y `react-dom@19.2.1→19.3.1`; `patch-package@8.0.1` evaluar retirar o reclasificar a dev: declarado prod, sin referencias/patches localizados; actualizar sus transitivas solo si se conserva. |
| Desarrollo | `@types/node@20.17.17→24.19.4`; `@types/react@19.2.7→19.3.3`; `@types/react-dom@19.2.3→19.3.0`; `eslint@8.57.0→9.39.5`; `eslint-config-next@15.5.9→16.5.0`; `postcss@8.5.2→8.5.34`; `prisma@5.22.0→7.10.1`; `typescript@5.7.3→5.9.3`; `tailwindcss@3.4.17` conservar; `genkit-cli@0.0.2` retirar con scripts Genkit en C2. |

`tsx` no está declarado ni resuelto en el lock, aunque los scripts `genkit:*` lo invocan. No agregarlo: retirar esos scripts bajo D1 deja de requerirlo. Los paquetes Radix son actualizaciones por API visual, no respuesta directa a advisories npm de este lock.

## 5. Dependencias transitivas prioritarias

Versiones exactas de candidato verificadas con `npm view` el 2026-12-04; se deben reconciliar con padres y peers al regenerar el lock, no forzar con overrides:

| Paquete/cadena | Lock | Candidato compatible consultado | Decisión |
|---|---:|---:|---|
| `cross-spawn` vía patch-package/ESLint | 7.0.6 | 7.1.2 (`7x` dist-tag; latest 8.0.0 exige Node >=22.13) | C2/C6; evaluar primero `patch-package`. |
| `handlebars` vía dotprompt/Genkit | 4.7.8 | 4.7.10 | Candidato a desaparecer con D1; verificar grafo. |
| `protobufjs` vía proto-loader/gRPC/Genkit | 7.5.4 | 7.6.6 (`latest-7`; latest major 8.8.1) | No actualizar manualmente si se retira Genkit. |
| `proxy-addr` vía Express/Genkit | 2.0.7 | 2.0.8 | Corregido; medir tras C2. |
| `fast-uri` vía AJV/Genkit | 3.1.0 | 3.1.9 (dist-tag `three`) | Corregido en 3.x; medir tras C2. |
| `body-parser` vía Express/Genkit | 1.20.4 | 1.20.9 (`latest-1.x`) | Corregido en rama 1; medir tras C2. |
| `@grpc/grpc-js` vía proto-loader/Genkit | 1.14.3 | 1.14.7 latest | Cadena D1; no fijar sin padre. |
| OpenTelemetry exporters/sdk/propagators vía Genkit | lock versions y rutas completos en el JSON | actualizar padre o retirar la cadena | No fijar paquetes 0.x/1.x aislados. |
| `postcss` vía Next y dev root | 8.4.31, 8.5.2 | 8.5.34 | Compartida; arreglar junto con Next y PostCSS root. |
| `nanoid` vía PostCSS | 3.3.8 | 3.3.20 (`legacy`) | Mantener rama requerida por padres. |
| `source-map-js` vía PostCSS | 1.2.1 | 1.3.0 | Resolver por PostCSS. |
| `lodash` vía Recharts | 4.17.23 | 4.18.1 | Usar Recharts 2.15.4 primero. |
| `brace-expansion`, `minimatch`, `glob`, `js-yaml`, `sucrase` | versiones/rutas en JSON; eslint, Tailwind/PostCSS y tooling | versiones compatibles en registro, audit detallado en artefacto | Resolver vía familias ESLint/Tailwind; considerar scope dev/prod por ruta. |
| `tmp` vía patch-package; `qs` vía Express | 0.2.5; 6.14.2 | 0.2.7; 6.17.1 | C2 y cadena Genkit; no overrides. |

No calcular una supuesta reducción de advisories por retirar Genkit. El JSON actual vincula las rutas; la reducción comprobable requiere el nuevo lock resuelto en una futura C2 autorizada. Zod es dependencia compartida y permanece necesaria para el formulario de reservas.

## 6. Genkit: inventario para C2 (sin retirar ahora)

| Área | Evidencia estática | Acción futura bajo D1 |
|---|---|---|
| Paquetes directos | Producción: `genkit`, `@genkit-ai/google-genai`, `@genkit-ai/next` (todos lock 1.16.1). Desarrollo: `genkit-cli@0.0.2`. | Evaluar retiro de los cuatro en conjunto; dejar cliente de IA y servidor fuera del núcleo. |
| Flujo/config | `src/ai/genkit.ts`, `src/ai/dev.ts`, `src/ai/flows/automated-conflict-resolution.ts`. | Retirar referencias operativas/config de IA, conservando fuentes e historial en baseline. |
| Ruta | `src/app/api/automated-conflict-resolution/route.ts` importa el flujo y está autenticada. | La ruta y su respuesta de error/mock se retiran del núcleo; revisar contrato del cliente antes. Búsqueda textual no halló llamada a esa ruta en UI bajo `src`. |
| Variables/datos | El flujo consulta `GEMINI_API_KEY`; prompt recibe `roomId`, fecha, minutos de inicio/fin y `doctorId`. | Eliminar referencia operativa/config/documentación Gemini. Nunca enviar datos durante pruebas. No se vio nombre ni contenido clínico en el esquema estático del prompt. |
| Simulaciones | Sin key, devuelve `hasConflict=true` y turnos +60/+120 min sin consultar reservas reales. | Retirar mock; no confundirlo con detección ni prevención. |
| Documentación/config | `docs/architecture-map.md` documenta route, flow y fallback; diagrama UI contiene AI Conflict Flow. Avisos históricos citan imports opcionales ausentes `@genkit-ai/firebase` y exporter Jaeger. | Actualizar únicamente documentación vigente cuando C2 se autorice. No editar manifests históricos; confirmar que paquetes opcionales no están en el grafo actual. |
| Dependencias transitivas | Vulnerabilidades transitivas Genkit aparecen por cadenas en el JSON: `handlebars`, `protobufjs`, `proxy-addr`, `fast-uri`, gRPC, OpenTelemetry, Express/body-parser/qs, gaxios/uuid y otras. Zod es compartida; `postcss`, `sharp`, `lodash`, `cross-spawn` tienen padres ajenos a Genkit. | Retirar/reconstruir el grafo, luego reconciliar advisories; no sumar paquetes para pronosticar resultados. |

**Reserva funcional:** `src/app/api/bookings/route.ts` carga reservas del día, evalúa traslapes de sala y profesional secuencialmente y crea la reserva si no encuentra conflicto. Eso no demuestra prevención efectiva ante carreras concurrentes (TOCTOU); la prueba concurrente y restricción de integridad son tema separado. La recomendación de Genkit no consulta esa BD, así que no sustituye el algoritmo determinista.


## Estado tecnológico aceptado C3-R3 — 2026-12-09

Este corte complementa, no sustituye, la auditoría B1 histórica (Node 22/npm 10 y lockfile baseline). Candidato certificado: Node 24.23.0/npm 11.21.3 portable; Next 16.5.1; React/DOM 19.3.1; Sharp 0.35.6; Prisma/@prisma Client 5.22.0; PostgreSQL 16.16; ESLint 10.16.0 Flat Config; cross-spawn 7.1.2 en las cadenas corregidas. Los hashes de package.json/lock están en los artefactos G1-A-R1.

Auditoría C3-R3: 8 paquetes y 17 GHSA únicos (4 high, 4 moderate, 0 critical). La actualización transitiva cross-spawn 7.0.6→7.1.2 retiró tres GHSA, incluido el crítico reportado en C3-R2. Mantener restricción de producción hasta tratar advisories restantes por cadena, alcance y aplicabilidad; los conteos no equivalen a explotabilidad ni certificación.

Genkit, Google GenAI, `@genkit-ai/next`, `genkit-cli` y `patch-package` se retiraron del candidato durante C2; Zod y dependencias compartidas permanecen. Prisma no migró a 7, PostgreSQL conserva major 16 y las nueve migraciones no cambiaron. C4–C7 no iniciadas.

ESLint 10 termina sin errores; quedan seis advertencias justificadas. Los cinco controles compensatorios externos no son parte de `npm run lint`; su adaptación permanente y `check:quality` pertenecen a G1-C.

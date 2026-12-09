# Hallazgos pendientes de auditoría dinámica

IDs históricos, prioridades propuestas (P0 antes de producción, P1 alta, P2 media, P3 baja). Los hallazgos de Firebase no se trasladan automáticamente a PostgreSQL.

| ID | Hallazgo | Prioridad |
|---|---|---|
| CW-H01 | Traslapes concurrentes | P0 |
| CW-H02 | Firebase Functions protocolo, histórico | Histórico |
| CW-H03 | Autorización de cambios de estado | P1 |
| CW-H04 | Permisos y alcance | P0 |
| CW-H05 | Protección de información | P0 |
| CW-H06 | Mocks y respuestas simuladas | P2 |
| CW-H07 | Credenciales históricas | P1 |
| CW-H08 | Compatibilidad Windows | P1 |
| CW-H09 | Cobertura de pruebas | P1 |
| CW-H10 | Autorización clínica ECE | P0 |
| CW-H11 | Rate limit en memoria | P1 |
| CW-H12 | SQLite residual | P3 |
| CW-H13 | Credenciales estáticas de desarrollo | P1 |
| CW-H14 | Roles/conexiones PostgreSQL | P1 |
| CW-H15 | ECE no consolidado en Git | P1 |
| CW-H16 | PostgreSQL histórico no recuperado | P2 |
| CW-H17 | Folios concurrentes | P0 |
| CW-H18 | Expedientes duplicados | P0 |
| CW-H19 | Coherencia temporal de reservas | P1 |
| CW-H20 | Transiciones de reservas | P1 |
| CW-H21 | Validaciones clínicas antes de firma | P0 |
| CW-H22 | Auditoría clínica | P0 |
| CW-H23 | Trazabilidad de exportaciones | P1 |
| CW-H24 | Aislamiento incompleto de ECE mediante feature flag: rutas administrativas de establecimiento y catálogos no bloqueadas por `ENABLE_ECE=false` | Aceptado temporalmente para recuperación local; resolver antes de habilitar o exponer ECE |
| CW-H25 | Vulnerabilidades reportadas por npm durante instalación de dependencias recuperadas: 30 moderadas, 16 altas y 5 críticas (51 total) | P0 antes de producción; analizar individualmente en auditoría técnica, sin `npm audit fix` ni actualización automática |
| CW-H26 | Seis relaciones de catálogo en `Patient` son opcionales en `schema.prisma`, mientras sus columnas FK son NOT NULL en PostgreSQL: `sexoCatalogo`, `entidadNacimiento`, `entidadResidencia`, `municipioResidencia`, `localidadResidencia`, `nacionalidadCatalogo` | P2; revisar semántica de relaciones antes de cambios futuros de esquema. No se alteró esquema ni migraciones durante CW-R1-A2 |

CA ECE históricos: CA-01 campos mínimos paciente; CA-02/03 validación de firma historia/nota; CA-04 bloqueo firmado; CA-05 auditoría; CA-06 exportaciones. No acreditados por pruebas. Revisar seguridad transversal antes del MVP y controles ECE antes de activar módulo.

## Hallazgos registrados durante CW-R1-A3

| ID | Hallazgo | Prioridad/estado |
|---|---|---|
| CW-H27 | `npm run build` (CW-R1-A2) reportó imports opcionales ausentes `@opentelemetry/exporter-jaeger` y `@genkit-ai/firebase` en el flujo Genkit de resolución automática de conflictos | P1 antes de habilitar IA; build finalizó correctamente; reproducido en A2, paquetes no instalados |
| CW-H28 | `npm run lint` usa `next lint`, marcado obsoleto por Next.js 15.5.14 | P2; lint terminó sin errores; reproducido en A2 |
| CW-H29 | `scripts/create-admin.js` recibe la contraseña como argumento; `scripts/smoke-api.ps1` también la transmite por argumentos, inicia otra instancia, modifica settings/datos y borra registros durante limpieza | P1; no ejecutar para recuperación. Revisados estáticamente en A3, no ejecutados |

## Evidencia adicional CW-R1-A3-R1

CW-H24 reproducido: al visitar el propietario la administración de Establecimiento, el navegador solicitó GET `/api/ece/catalogs/tipo-establecimiento` (200), cuya implementación siembra seis tipos con `createMany` si no hay filas y no valida `ENABLE_ECE`. La pantalla también solicitó catálogos base, municipios y localidades, que respondieron 403 por ECE desactivado. GET establecimiento devolvió vacío. No se crearon establecimientos ni registros clínicos. Los conteos de catálogo reflejan únicamente esos seis tipos; la atribución a la navegación está sustentada por la ruta y los logs observados.

Pruebas API A3-R1: login incorrecto 401, login correcto 200, sesión `/api/auth/me` 200, logout invalida sesión; ADMIN no superadmin recibe 403 al cambiar settings protegidos; DOCTOR recibe 403 en funciones administrativas y al actuar sobre reservas de terceros. Consultorios y colaboradores: altas/listados/edición 200; tipos inválidos y licencia profesional vacía 400. Seis reservas creadas; traslape secuencial por sala y profesional 409. Estados `in_use`, `done` y `cancelled` aceptados. CSV local retornó 200 y contenido esperado. No se probó concurrencia ni flujo visual automatizado.

## Tratamiento en CW-R1-GIT-C1-R1

- CW-H25, CW-H27 y CW-H28 permanecen abiertos para CW-SEC-01. La sustitución del comando `lint` por ESLint directo elimina la invocación obsoleta del árbol candidato, pero no constituye auditoría/actualización de dependencias ni cierre de H28 en sentido técnico.
- CW-H29: los scripts históricos que recibían contraseñas por argumentos fueron retirados del árbol candidato y preservados fuera de él; el historial local aún contiene esos objetos y no es publicable. No se reescribió historia ni se considera saneamiento histórico completo.

## Evidencia complementaria CW-SEC-01B1 — 2026-12-04

### CW-H25 — reconciliación de auditoría npm

- La auditoría B1 usó `package-lock.json` SHA-256 `5bac88695b458b1771a319e495444ad17e1c139112f2115e13fb15d60bc717a8`, Node `v22.21.0`, npm `10.9.4`, `npm.cmd` y caché nueva/exclusiva bajo `%TEMP%\ClinicWise-CW-SEC-01B1-20261204\npm-cache`.
- `npm audit --json` terminó con código 1 y JSON completo válido: 51 paquetes vulnerables (5 críticas, 16 altas, 30 moderadas) y 114 GHSA únicos. `npm audit --omit=dev --json`: 45 paquetes (5 críticas, 15 altas, 25 moderadas) y 109 GHSA únicos. `npm outdated --json` produjo JSON válido con 43 directas de producción con wanted/latest disponible. Los códigos 1 son findings/actualizaciones, no fallo de ejecución.
- CW-H25 conserva la captura histórica 51/30 moderadas/16 altas/5 críticas sin IDs archivados. El informe 01A entregado al propietario reportó 78 total y 63 producción (9 críticas, 27 altas, 27 moderadas), pero no se recibieron JSON, runtime/npm exactos ni lista de advisories. La captura actual vuelve a coincidir numéricamente con H25 pero no permite concluir que sea el mismo set. Registrar divergencia frente a 01A como pendiente de reconciliación por ID, rango, versión y cadena; no borrar ninguno de los reportes previos.
- Inventario íntegro de paquetes, versiones lock, advisory/rango, `fixAvailable` y cadenas directas de producción/desarrollo está fuera del repositorio en `%TEMP%\ClinicWise-CW-SEC-01B1-20261204\evidence\audit-reconciliation.json`; entradas originales de auditoría/outdated y metadata npm están en el mismo directorio. `evidence-sha256.txt` y `evidence-sha256.txt.sha256` registran los hashes de evidencia y del manifiesto. El registro npm recibió solo la metadata del árbol y nombres/versiones consultados; no se transmitió fuente, secretos ni datos clínicos.
- Prioridades confirmadas por la captura: Next `15.5.14` (crítica, 31 GHSA); Sharp `0.34.5` vía Next; `cross-spawn 7.0.6` vía `patch-package`; `handlebars 4.7.8`, `protobufjs 7.5.4`, `proxy-addr 2.0.7`, `fast-uri 3.1.0`, gRPC/OpenTelemetry y Express por Genkit; PostCSS raíz y anidado vía Next; Zod `3.25.76` también directo. El registro complementario enlaza rangos y IDs individuales.

### CW-H27 — Genkit

- D1 aprobada como diseño: retirar Genkit del núcleo operativo en C2, preservando íntegro el baseline; aún no se retiró nada. El inventario está en `docs/modernizacion/CW-SEC-01B_MATRIZ_TECNOLOGICA.md`.
- La ruta `POST /api/automated-conflict-resolution` invoca el flow; el prompt potencialmente envía `roomId`, `doctorId`, fecha y minutos a Gemini si `GEMINI_API_KEY` existe. Sin key, el mock inventa conflicto y slots +60/+120 sin consultar BD. No contactar Gemini. No se encontró una llamada de UI a esa ruta mediante búsqueda textual bajo `src`.
- Preservar la detección determinista actual en `/api/bookings`; la comprobación es secuencial y no acredita ausencia de carreras concurrentes. `zod` no puede retirarse por Genkit solamente porque `src/components/booking-modal.tsx` lo importa directamente.

### CW-H28 — lint y herramientas

- En el árbol auditado `package.json` ejecuta `eslint src`, no `next lint`; la advertencia histórica de Next 15.5.14 no coincide con el script actual. Revisar configuración al migrar ESLint 9/Next 16. B1 no ejecutó lint.
- `tsx` se invoca en scripts Genkit pero no está declarado ni resuelto en el lock. D1 permite retirar esos scripts en C2; no agregar dependencia durante B1.

### Hallazgos relacionados que siguen abiertos

- CW-H24 ECE sigue aislado de forma incompleta; D1 no autoriza eliminar ECE. C0 debe verificarlo desactivado.
- CW-H26 seis relaciones Prisma opcionales contrastan con FK SQL obligatorias; D5 la mantiene separada. No se corrigieron relaciones ni migraciones.
- CW-H29 contraseñas históricas y datos Git siguen dentro de preparación operativa/publicación. No se abrió ni publicó historial durante B1.

## Estado tras CW-SEC-01C3-R3 — 2026-12-09

| ID/tema | Estado vigente | Evidencia/límite |
|---|---|---|
| CW-H01 | Abierto | Doble aceptación concurrente reproducida; pruebas acotadas no demuestran atomicidad. |
| CW-H19 | Abierto | Se aceptó intervalo invertido (`endMin < startMin`). |
| CW-H20 | Abierto | Estados caracterizados; no se rediseñó la máquina. |
| CW-H24 | Abierto | ECE desactivado produjo siembra de seis catálogos en baseline; no corregido. |
| CW-H26 | Abierto | Discrepancia de nulabilidad Prisma/PostgreSQL; esquema y migraciones intactos. |
| CW-H27 | Retirado del núcleo operativo por D1 | Genkit/Google GenAI, flow, mock y dependencias exclusivas retirados en C2. D1.1 es tombstone 404, no servicio Genkit. Imports opcionales quedan como antecedente histórico. |
| CW-H28 | Resuelto para `next lint`; advertencias aún documentadas | ESLint 10 Flat Config, cero errores y seis advertencias justificadas (cinco navegaciones y `incompatible-library` en `booking-modal.tsx`). React Compiler desactivado. |
| CW-H30 | Abierto | Rutas API/UI desconocidas pueden devolver 307; not-found global no cambió. |
| Seguridad residual | Restricción de producción | C3-R3: 8 paquetes/17 GHSA (4 altos, 4 moderados, 0 críticos); cross-spawn actualizado a 7.1.2. |
| Privacidad de avatares | Revisar antes de producción | T14 observó solicitudes externas a picsum/fastly con identificadores sintéticos; revisar privacidad y dependencia del tercero. |
| Login visual | Pendiente | Revisar formulario; evidencia actual no demuestra defecto de autenticación. |
| Incidente documental | Preservado | Journal suplementario no se recuperó exactamente; reconstrucción/alcance constan en C3-R3. |

Las auditorías B1 (51 total/45 producción, 2026-12-04) son históricas. C3-R3 (8/17 GHSA) es el corte posterior y no sustituye evidencias anteriores. No cerrar hallazgos restantes en G1-B.
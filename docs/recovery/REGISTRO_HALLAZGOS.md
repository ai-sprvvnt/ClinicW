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
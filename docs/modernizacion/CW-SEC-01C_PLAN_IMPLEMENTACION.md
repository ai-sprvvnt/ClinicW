# CW-SEC-01C — Plan de implementación propuesto

> **Estado actualizado al 2026-12-09:** este plan fue escrito antes de C0 y se conserva como propuesta histórica. C0-A/C0-B están cerradas; C1, C2 (incluida D1.1) y C3-R3 están aceptadas. G1-B incorpora C1–C3 en Git. Versiones y estrategia ESLint de las secciones siguientes son referencias históricas; el estado efectivo se registra en `CW-SEC-01B_MATRIZ_TECNOLOGICA.md`. C4–C7 no iniciadas y requieren autorización. No están implementados el pin permanente Node, `check:quality`, controles compensatorios versionados ni regresión versionable (propuestas G1-C).

**Diseño de referencia:** CW-SEC-01B1, decisiones D1–D6 aprobadas.\
**Estado:** propuesta; C0 no ha sido autorizada ni iniciada.\
**Regla:** volver a consultar versions, peers, engines, advisories y dist-tags antes de cada grupo.

## 1. C0 — Aislar y capturar baseline

### Diseño ejecutable pendiente de autorización

| Elemento | Propuesta |
|---|---|
| Raíz externa local | `%LOCALAPPDATA%\ClinicWise\cw-sec-01\` para worktree baseline, configuración temporal y artefactos operativos. No guardar secretos ni runtime bajo árbol versionado. |
| Baseline de código | Crear en una futura C0 un worktree detached en `...\baseline\source` apuntando a HEAD `61197a06070177f0b856b2a14ed2c151f6b19fb2`. No mover ni modificar la rama `recovery/cw-r1-baseline`; no exportar historia Git. Antes del checkout, escanear localmente los archivos versionados por secretos sin imprimirlos. |
| Candidato | Mantener la rama activa `feat/cw-sec-01-modernizacion` como fuente candidata; conservar en ella cambios CW-SEC permitidos. El candidato y baseline tienen árboles separados. |
| Runtime de baseline | Runtime observado para esta intervención: Node `22.21.0` / npm `10.9.4`. Es una referencia reproducible presente, no prueba de cuál runtime se usó en recuperaciones anteriores. Registrar exactamente al inicio. |
| Runtime objetivo posterior | Node `24.22.3` / npm `11.19.1`, portable Win x64. Obtener ZIP oficial solo con permiso para C1 y verificar firma/checksum. No instalarlo durante C0/B1 sin alcance explícito. |
| Compose baseline | Proyecto `cw-sec01-baseline-20261204`; DB `clinicwise_sec01_baseline`; volumen `cwsec01_baseline_pgdata_20261204`; migrador y rol app propios. |
| Compose candidato | Proyecto `cw-sec01-candidate-20261204`; DB `clinicwise_sec01_candidate`; volumen `cwsec01_candidate_pgdata_20261204`; credenciales y roles distintos al baseline. |
| Imagen | Candidata `postgres:16.16-alpine` desde imagen oficial. En C0 resolver y registrar digest exacto para plataforma, provenance/labels y SHA del manifiesto antes de pull; no descargarla ahora. Mantener Postgres 16. |
| Roles | Usuario de runtime limitado a las operaciones de aplicación; usuario de migraciones separado y usado solo para esquema. Shadow DB aislada si Prisma la necesita. Nunca usar superuser como `DATABASE_URL` de aplicación. |
| Secretos | Generar secretos nuevos y aleatorios fuera del repositorio; un archivo env por entorno, local y no versionado. No mostrar sus valores ni reutilizar roles históricos. No usar datos/credenciales de recuperación. |
| Bind/puertos | Apps solo loopback: candidatos `127.0.0.1:19102` baseline y `:19103` candidato. Postgres loopback `127.0.0.1:55432` y `:55433`; puertos **no verificados**. 9002 y 54332 se reportaron ocupados. Si colisionan, elegir puertos libres y registrar antes/después. |
| Ejecución | Secuencial para bajar consumo: baseline DB/app/pruebas, detener únicamente su proyecto por nombre, luego candidato. No compartir DB, volúmenes, env ni runtime. |

El repositorio actual fija el puerto 9002 en scripts Next; en C0 no cambiar `package.json`: invocar la CLI local con host/puerto explícitos solo tras revisar lifecycle scripts. No iniciar en B1.

### Comprobaciones y aceptación C0

1. Confirmar Git/Orca, worktree baseline exacto y que `recovery/cw-r1-baseline` siga intacta.
2. Inspección local no divulgativa de archivos trackeados antes de crear checkout/fixtures; excluir secretos, env files, respaldos e historia.
3. Verificar que Docker Engine está disponible, versión efectiva, memoria/espacio y que los puertos candidatos están libres. No asumir que CLI equivale a daemon.
4. Confirmar proyecto/containers/volúmenes de ClinicWise ajenos al prefijo CW-SEC y protegerlos. Prohibido usar `clinicwise_recovery`.
5. Resolver imagen oficial por digest y guardar procedencia, tag, arquitectura y hash.
6. Revisar scripts lifecycle; instalar reproduciblemente desde lock solo tras permiso de C0 que incluya downloads. Capturar logs, Node/npm, lock hash y scripts ejecutados.
7. Crear bases vacías. Aplicar migraciones solo a nuevas bases con usuario de migración; no usar base existente. Confirmar migraciones sin alterar los nueve archivos históricos.
8. Ejecutar la batería baseline abajo; registrar defectos preexistentes separados de regresiones futuras.

### Reversión / limpieza

Detener solamente el proyecto Compose explícitamente nombrado y con configuración CW-SEC. Conservar volúmenes entre runs diagnósticos. Eliminar volúmenes solo tras identificar su nombre exacto, verificar etiquetas y obtener autorización de limpieza; no usar `down -v`, comodines ni comandos sobre todos los proyectos. Cerrar la sesión runtime portable para revertir activación; no tocar Node/PATH global.

## 2. Batería de regresión para baseline y cada grupo

No ejecutar todavía. Usar fixtures 100% ficticios, cuentas nuevas y base limpia para cada repetición.

| Etapa | Pruebas/criterio |
|---|---|
| Reproducibilidad | Hash de lock conocido; lifecycle scripts revisados; `npm ci` reproduce árbol sin cambios al manifest/lock. Guardar código, árbol resuelto y alertas. No tratar `npm audit` código 1 como fallo de comando. |
| Prisma | `prisma generate`; validación schema; migraciones desde cero en DB nueva; comparar tablas/FK/índices; conexión app vs migrador; shadow DB distinta. Revisar y reportar CW-H26 sin arreglar cardinalidades automáticamente. |
| Build/calidad | Typecheck, lint, build y arranque loopback; `tsx` ausente diagnosticado; ninguna prueba contra DB histórica. |
| Login/sesiones | Login correcto/incorrecto, cookies, expiración, sesión inválida/revocada, logout. Probar hash de contraseñas ficticias contra costo/formato; preservar hashes existentes. |
| Permisos | Matriz ADMIN/DOCTOR y endpoints directos; pruebas negativas de acción/alcance para cada ruta protegida. |
| Espacios y colaboradores | Alta/listado/edición con datos ficticios; valores inválidos; persistencia tras recarga. No rediseñar UI. |
| Reservas | Crear, editar/cambiar estado, agenda y CSV. Traslape secuencial sala/profesional; solicitudes concurrentes sincronizadas al mismo intervalo; comprobar persistencia en BD y resultado 409/exclusión. No confundir test secuencial con garantía de integridad concurrente. |
| ECE | Feature flag desactivado, rutas administrativas, catálogos, menús y API negativas; no sembrar ni borrar registros clínicos. ECE permanece conservado. |
| Navegador | Login hidratado, formularios, calendario, gráficos, agenda, accesibilidad básica y export; imágenes Next/remotePatterns; confirmar visualmente Radix/React Day Picker/Tailwind. Evaluar primero automatización ya presente antes de agregar herramientas. |
| Genkit C2 | Después de retirada aprobada: endpoint AI no disponible en núcleo, ningún UI/script lo invoca, no se consulta Gemini; POST reservas mantiene detección determinista, mensajes y persistencia. |

Fallos ya presentes en baseline deben etiquetarse como hallazgo previo, incluyendo CW-H26, race potencial de reservas, Genkit mock/warnings, `tsx` no resuelto y tooling obsoleto/no coincidente. No atribuirlos a una actualización salvo evidencia comparativa.

## 3. Orden, dependencias y criterios por grupo

| Grupo | Alcance/orden | Criterios de aceptación | Reversión y riesgos |
|---|---|---|---|
| C0 — Infraestructura y baseline | Diseño de esta página; permiso propio antes de construir. Runtime actual observado, PG16.16 digest, volúmenes/DB/credenciales independientes. | Baseline reproducible, lock hash intacto y resultados con fallos preexistentes etiquetados. Puertos loopback comprobados. | Detener solo proyecto propio; preservar volumes; baseline de recovery protegido. |
| C1 — Runtime/reproducibilidad | Node24.22.3/npm11.19.1 portable; tipos Node24.19.4; fijar versión/package manager y engines de proyecto. | Hash/firma oficial, rutas runtime exactas, instalación determinista en baseline y candidato, scripts lifecycle revisados. | Retirar runtime local/cerrar sesión; no global changes. Riesgo de lifecycle/native Sharp. |
| C2 — Genkit/dependencias superfluas | D1: paquetes directos, transitive graph, endpoint/flow, scripts, `GEMINI_API_KEY`, mocks y docs vigentes. `patch-package` evaluado aparte. Zod se conserva por `booking-modal`. | `npm audit` reprocesado sobre nuevo lock; dependencias no usadas justificadas; endpoint sin clientes; booking determinista preservado; ECE intacto. | Revertir grupo C2 de forma atómica; riesgo de referencias dinámicas/documentales no detectadas. |
| C3 — Next/React/Sharp | Next16.5, React/DOM19.3.1 y Sharp0.35.6, config ESLint Next16. Ejecutar después C0/C1/C2 y snapshot baseline. | Advisory scan sin críticos/altos aplicables pendientes; App Router, actions, route handlers, images, config/build y login cubiertos. | Revertir Next/React/Sharp/config juntos; fallback 15.5.29 solo con bloqueo justificado. Riesgo de API de Next16/Turbopack e imágenes. |
| C4 — Prisma/PostgreSQL | Prisma CLI/Client/adapter 7.10.1, pg8.23.1; ESM, generator output, config, env, pool y scripts. PG16.16. Separar H26. | `generate`, schema validate, migrate deploy en DB nueva, queries CRUD/sesiones/transacciones y pool/SSL reproducibles; 9 migraciones preservadas. | Revertir toolchain/client/code al snapshot del grupo; nunca editar historia de migraciones. Riesgo breaking ESM/adaptador/URL. |
| C5 — Validación/auth/transitivas | Zod4.6.7, resolvers7.0.10, bcryptjs3.0.3 y cadenas restantes; resolver por padres. No tocar reglas funcionales salvo adaptación. | Schemas y errores coherentes; login/hash/session regresión; grafo dev/prod sin críticos aplicables sin tratamiento. | Revertir paquete y código relacionado juntos. No migrar hashes automáticamente. |
| C6 — TypeScript/ESLint/UI | TS5.9.3, ESLint9.39.5/config Next16, tipos React19.3, Radix, RHF, Day Picker9.14, Recharts2.15.4; Tailwind3 preservado. | Typecheck/lint; formularios/calendario/gráficos en navegador; peer deps validados. | Revertir familia visual puntual; cambios mayores (Recharts3, DayPicker10, Tailwind4) diferidos. |
| C7 — Estabilización/auditoría | Lock final, auditoría full/prod, revisión de excepciones, soporte, inventario de instalación. | 0 critical aplicable sin remediar; 0 high aplicable sin tratamiento aprobado; todas directas revisadas; dependencias transitivas clasificadas; runtime soportado; instalación reproducible; cero regresiones del comportamiento validado. | Rollback a último grupo aceptado. Excepciones requieren razón, mitigación, responsable y revisión. No declarar producción solo por npm audit. |

Cambios funcionales se mantienen separados. No incluir rediseño de espacios, colaboradores ni agenda. Conservar abiertos autorización, concurrencia e integridad clínica de otras auditorías.

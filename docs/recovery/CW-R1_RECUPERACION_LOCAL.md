# CW-R1 — instrucciones de siguiente etapa (no autorización)

Primera intervención CW-R1-A0: solo lectura. Verificar manifiesto del paquete, ruta nueva fuera de originales, Node/npm/Docker/Compose disponibles, puertos libres, lockfile, esquema y las 9 migraciones. Inventariar contenedores/volúmenes sin arrancar ni conectar a bases. Revisar scripts de instalación/migración/seed, requisitos de roles y flags ECE, sin ejecutar. Confirmar que la ruta de trabajo no es Concultorios_clinica ni ninguna fuente histórica. Proponer entorno nuevo, nombres/puertos únicos y configuración local. Emitir CW_R1A0_LISTO_PARA_AUTORIZACION o CW_R1A0_REQUIERE_REVISION. No instalar, inicializar Git ni modificar archivos.

## Resultado CW-R1-A2 (2026-12-02)

Ruta oficial: `C:\Users\Felipe García\orca\projects\Concultorios_clinica`. PostgreSQL recuperado escucha únicamente en `127.0.0.1:54332`; aplicación y shadow son bases nuevas e independientes. Se desplegaron las nueve migraciones PostgreSQL con Prisma 5.22.0; `migrate status` confirma esquema actualizado. No usar `migrate dev`, `reset`, `db push` ni seeds para la operación recuperada.

Validaciones: `prisma validate`, `npm run typecheck`, `npm run lint` y `npm run build` exitosas. Build registra dos advertencias de dependencias opcionales Genkit/OpenTelemetry ausentes; lint advierte que `next lint` está obsoleto. Hay diferencia de opcionalidad en seis relaciones de Patient frente a columnas FK NOT NULL; ver `ESTADO_RECUPERADO.md` y CW-H26.

La aplicación se mantiene en `http://127.0.0.1:9002/`, enlazada a loopback, con `ENABLE_ECE=false`; Ctrl+C en la terminal del proceso la detiene. No se creó usuario inicial. El script existente `create-admin.js` toma contraseña en argumento, así que no usarlo con credencial válida hasta definir un método de entrada que no la exponga en la lista de procesos o el historial.

Tras aprobación específica: crear entorno aislado con PostgreSQL 16 y volumen nuevo, sin tocar clinic_postgres_data; bind loopback, puerto libre confirmado (ej. 55432), usuario de aplicación y migrador nuevos; shadow DB separada si necesaria. Generar .env local no versionado, ENABLE_ECE=false, Gemini sin clave. Revisar lock y scripts lifecycle antes de npm ci. Generar Prisma, validar y aplicar migraciones únicamente a DB nueva; no reset ni scripts destructivos. Verificar typecheck/build con comandos compatibles Windows; iniciar aplicación loopback (ej. 9002 libre). Crear cuentas ficticias con credenciales nuevas mediante procedimiento revisado. No usar el compose histórico directamente.

## Registro CW-R1-A1 (2026-12-02)

Ruta oficial autorizada: `C:\Users\Felipe García\orca\projects\Concultorios_clinica`. El paquete pasó el manifiesto (388/388), no había `.env` histórico y `.env` nuevo queda ignorado por Git. La rama, HEAD e índice iniciales se conservaron; no se inicializó ni modificó Git.

Archivos de infraestructura: `docker/compose.cw-recovery.yaml` y `.env` (privado, no versionable). El Compose usa proyecto `clinicwise-recovery`, servicio PostgreSQL 16, volumen `clinicwise_recovery_pgdata`, base inicial `clinicwise_recovery` y puerto loopback 55432. Plan de identidades: bootstrap administrativo PostgreSQL; `clinicwise_app` sin superusuario, `CREATEDB` ni propiedad de base; `clinicwise_migrator` con propiedad solo de las bases de aplicación/shadow para DDL de migraciones. El servicio no alcanzó estado saludable: Windows reserva 55432, así que no se crearon las bases shadow ni las identidades app/migrator. No cambiar el puerto sin resolver la colisión y actualizar esta topología.

`npm.cmd ci` completó; `next@15.5.14`, `prisma@5.22.0` y `@prisma/client@5.22.0` coinciden con el lock. Prisma validó `schema.prisma` y generó el cliente. Permanecen pendientes la conectividad PostgreSQL y la verificación de privilegios efectivos. No se iniciaron Next.js ni migraciones.

Comandos de operación previstos después de resolver el puerto y confirmar el Compose:

```powershell
docker compose --env-file .env -f docker/compose.cw-recovery.yaml -p clinicwise-recovery up -d --wait
docker compose --env-file .env -f docker/compose.cw-recovery.yaml -p clinicwise-recovery stop
```

No usar `down -v`. El volumen creado por el intento fallido se conserva. No iniciar CW-R1-A2 hasta resolver el bloqueo del puerto, crear y validar roles/bases, y revisar los avisos de instalación.

## Resolución CW-R1-A1-R1

El puerto 55432 está excluido por Windows. Se verificaron 54332, 54331 y 54330 contra rangos excluidos, listeners, publicaciones Docker y bind loopback; los tres estaban libres y se eligió 54332, el primer candidato. El bind Docker fue exitoso.

Estado actual: PostgreSQL 16.13 saludable en `127.0.0.1:54332`, proyecto `clinicwise-recovery`, contenedor `clinicwise-recovery-postgres-1`, red `clinicwise-recovery_default` y volumen conservado `clinicwise_recovery_pgdata`. `.env` mantiene sus credenciales nuevas y sus tres URL apuntan al puerto 54332. `clinicwise_bootstrap` conserva propiedad administrativa de las bases. `clinicwise_app` no tiene `SUPERUSER`, `CREATEDB`, `CREATEROLE`, propiedad de base, membresías de rol ni permiso de creación en `public`; solo tiene `CONNECT` a la base app y `USAGE` de esquema. `clinicwise_migrator` no tiene `SUPERUSER`, `CREATEDB` ni `CREATEROLE`; tiene `CONNECT, CREATE` solo en las dos bases autorizadas y es propietario de sus esquemas `public`. Las ACL por defecto conceden a la aplicación SELECT/INSERT/UPDATE/DELETE en tablas y USAGE/SELECT en secuencias futuras creadas por el migrador.

Las tres conexiones nuevas se autenticaron mediante consultas de identidad con Prisma. No se ejecutaron migraciones ni se consultaron tablas de aplicación. Se mantiene `ENABLE_ECE=false`; no iniciar Next.js. Comandos vigentes:

```powershell
docker compose --env-file .env -f docker/compose.cw-recovery.yaml -p clinicwise-recovery up -d --wait
docker compose --env-file .env -f docker/compose.cw-recovery.yaml -p clinicwise-recovery stop
```

Se conserva `MANIFIESTO_SHA256.txt` original. Los hashes actuales de código fuente, esquema, migraciones y dependencias están registrados en `ESTADO_RECUPERADO.md`. CW-H25 documenta los 51 avisos npm, P0 antes de producción. No se iniciará CW-R1-A2 automáticamente.

Pruebas mínimas: login/logout, roles y rechazo no autorizado, CRUD de espacios/colaboradores, reserva válida y conflicto, agenda y estados, persistencia tras reinicio; verificar aislamiento de ECE tanto UI como API. Registrar fallos sin corregir fuera de alcance. No usar datos históricos, no exponer a LAN, no desplegar. Cualquier problema requiere evidencia y propuesta de corrección. El usuario deberá aprobar el baseline Git y la estrategia de reconciliación con el historial local por separado; no inicializar Git automáticamente.

## Avance CW-R1-A3 (2026-12-03)

La base sigue vacía en tablas operativas/ECE; 9/9 migraciones completadas. API local sin sesión devolvió 401 en `/api/auth/me`, consultorios, colaboradores y reservas; logout devolvió 200. No hay pruebas autenticadas ni datos ficticios creados porque se requiere contraseña elegida por el propietario. Se añadió `scripts/cw-r1-a3-create-superadmin.js`; leer el avance CW-R1-A3 de `ESTADO_RECUPERADO.md` para el comando seguro de ejecución interactiva. El auxiliar no se ejecutó.

No ejecutar `scripts/smoke-api.ps1`: inicia otra instancia en el puerto 9010, crea settings/datos y borra algunos registros durante su limpieza. Mantener servidor en loopback `127.0.0.1:9002`; revisión visual manual pendiente.

## Cierre CW-R1-A3-R1 (2026-12-03)

El superadmin confirmado por el propietario no se modificó. Se completaron pruebas de autenticación, sesiones, roles, colaboradores, consultorios, reservas, traslapes secuenciales y exportación CSV mediante API local. Los cinco colaboradores, cuatro consultorios y seis reservas ficticias permanecen en la base para revisión; inventario/IDs, resultados y limitaciones están en `ESTADO_RECUPERADO.md`. No ejecutar el runner inicial otra vez: exige base sin fixtures y no es un seed idempotente.

La visita del propietario a Establecimiento sembró seis tipos de establecimiento mediante GET no bloqueado por `ENABLE_ECE=false`; otras rutas de catálogos consultadas respondieron 403. No hay pacientes, expedientes ni establecimientos. CW-H24 queda reproducido y abierto. Mantener la aplicación en loopback y la revisión visual de los fixtures queda a cargo del propietario; no se inició otra etapa.

## Nota vigente tras CW-R1-GIT-C1-R1

Los comandos y scripts administrativos, smoke, seeds e importaciones históricas mencionados en registros anteriores fueron retirados del árbol candidato y preservados en fuentes/respaldo. Las menciones anteriores son evidencia histórica, no instrucciones de ejecución. Consultar los scripts presentes en `package.json`; mantener loopback y `ENABLE_ECE=false`. Los documentos bajo `docs/recovery/historical-agents/` son referencia histórica solamente.
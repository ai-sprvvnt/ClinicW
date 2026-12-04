# Estado recuperado — CW-R0-D3

Fecha: 2026-12-02. Candidato de trabajo, no release ni baseline Git aprobada.

Fuente principal: clinic.zip, rama dev, HEAD histórico reportado f2bda107919a3f6a758cbe9f30d58e7c0920d484; fuente histórica clinicw.zip, main, 37f10574733b0450f488a3307a7498c0154f5684. No se fusionó Firebase. Orca reportó copias y restauraciones verificadas con observación por eliminación de dos logs temporales; originales intactos según reporte. PostgreSQL histórico no inspeccionado.

Comparación directa de archivos recibidos y CSV: clinic 975 coincidencias, 7 hashes vacíos (rutas [id]), 1 índice distinto, 6 ausencias; clinic-web 361 coincidencias, 1 índice distinto, 6 ausencias. Los 23 archivos ece.zip coinciden byte por byte con clinic.zip. No se acredita hash original para las siete rutas vacías. Las ausencias son .idx (4), .vscode/settings.json y ZIP interno por fuente. No se presume que la diferencia de índice sea inocua; conservar el Git original localmente.

El paquete conserva el working tree de clinic, no su .git ni su staging. Los .env no se leyeron ni se incluyen. Los datos históricos son ficticios según el propietario. SQLite y PM2 logs quedan fuera; los respaldos locales contienen SQLite. Documentación de agentes histórica reubicada para evitar activación automática. No se ejecutaron scripts, instalaciones, migraciones, build ni pruebas funcionales. No se acredita cumplimiento clínico o normativo.

El compose histórico conserva sus nombres/volumen/puerto originales y NO debe iniciarse; se sustituyó la contraseña literal. Se sustituyeron contraseñas de URI en documentación histórica y se añadió una plantilla de entorno vacía. Los scripts de prueba pueden incluir credenciales ficticias estáticas; no son secretos nuevos ni aptos para producción; revisar antes de uso. Revisión de secretos por patrones no es garantía exhaustiva.

## Resolución CW-R1-A0 y avance CW-R1-A1 (2026-12-02)

F01: el propietario autoriza como ruta oficial `C:\Users\Felipe García\orca\projects\Concultorios_clinica`; se conserva el `.git` existente sin inicializarlo ni modificar referencias. F02: se acepta temporalmente ECE con `ENABLE_ECE=false`, solo infraestructura local y datos ficticios; no usar las rutas ECE de establecimiento ni catálogos y no modificar su código. Registrar CW-H24 por aislamiento incompleto.

El manifiesto SHA-256 del paquete verificó 388/388 archivos. Se creó `docker/compose.cw-recovery.yaml` para PostgreSQL 16 con proyecto y volumen exclusivos y enlace previsto a `127.0.0.1:55432`; se creó `.env` local con credenciales nuevas, ignorado por Git. Windows reserva el puerto 55432 (rango excluido 55423–55522), por lo que Docker no pudo iniciar el servicio. Quedaron creados el contenedor en estado `Created`, la red y el volumen nuevos; no se tocaron recursos de otros proyectos.

`npm.cmd ci` terminó con 782 paquetes añadidos y 51 avisos de vulnerabilidad (30 moderadas, 16 altas y 5 críticas); no se aplicaron correcciones. Prisma 5.22.0 validó el esquema y generó Prisma Client. No se ejecutaron migraciones, Next.js ni seeds. La creación de las bases de recuperación, shadow y roles se mantiene pendiente del desbloqueo del puerto.

## Resolución CW-R1-A1-R1 (2026-12-02)

El puerto 55432 caía dentro del rango reservado por Windows 55423–55522. Se seleccionó 54332: no está excluido, no tenía listener ni publicación Docker y aceptó un bind de prueba a loopback. El contenedor exclusivo `clinicwise-recovery-postgres-1` está saludable con PostgreSQL 16.13; publica solo `127.0.0.1:54332`. Se recreó únicamente ese contenedor, conservando `clinicwise_recovery_pgdata`.

Se verificaron las bases `clinicwise_recovery` y `clinicwise_recovery_shadow`. `clinicwise_bootstrap` conserva la propiedad administrativa de ambas. `clinicwise_migrator`, sin superusuario ni `CREATEDB`, tiene `CONNECT, CREATE` sobre esas dos bases y propiedad de sus esquemas `public`; no puede crear bases. `clinicwise_app` no es propietario, no es superusuario, no puede crear bases ni esquemas, y tiene `CONNECT` solo a la base de aplicación, `USAGE` de `public` y DML sobre tablas/secuencias futuras mediante ACL por defecto. Se probaron por Prisma las tres URL sin ejecutar migraciones.

Hashes actuales (SHA-256; agregados calculados sobre rutas relativas ordenadas y el hash SHA-256 de cada archivo):

| Alcance | Archivos | SHA-256 |
|---|---:|---|
| `src/` | 147 | `4f78b03479a29dedea9f4598204a5da0102828c1df0ca49cda23358f7836a488` |
| `prisma/schema.prisma` | 1 | `f4c255a744b6f0fe44e026e31e441d715133f1661d2f1460897528200622a5ab` |
| `prisma/migrations/` | 9 | `a6ef4dbdf1ea2b998527c4315cf332abb24919d43212ea7d163fc88f813e9e1e` |
| `package.json` | 1 | `06e9b1b30ed360d94a7226febf4753690ecab88d4101cd21ed254a710c14d53a` |
| `package-lock.json` | 1 | `5bac88695b458b1771a319e495444ad17e1c139112f2115e13fb15d60bc717a8` |

`MANIFIESTO_SHA256.txt` se conserva sin regenerar como evidencia del paquete original. CW-H25 registra las 51 vulnerabilidades reportadas durante `npm ci` (30 moderadas, 16 altas, 5 críticas), prioridad P0 antes de producción.

## Resolución CW-R1-A2 (2026-12-02)

Preflight: se confirmó la ruta autorizada, PostgreSQL 16.13 saludable en loopback `127.0.0.1:54332`, volumen exclusivo `clinicwise_recovery_pgdata`, puerto HTTP 9002 disponible y dependencias/Prisma Client ya presentes. HEAD sigue en `4e8db09dff2c7360b16e02739b555a895da0a9fb`; no se modificaron refs ni índice. Los cambios preexistentes del paquete continúan como archivos no rastreados del workspace. No se identificaron conexiones a infraestructura histórica.

Se verificó que `clinicwise_recovery` estaba vacía antes de migrar. Se aplicaron, en orden, las nueve migraciones PostgreSQL del paquete con Prisma 5.22.0 y `clinicwise_migrator`; todas terminaron correctamente. `migrate status` informa 9 migraciones y esquema actualizado. Inventario de metadatos: 28 tablas de negocio más `_prisma_migrations`, 48 índices, 65 restricciones, 0 secuencias y 3 tipos enum; 9 filas de migración finalizadas, 0 revertidas y 0 fallidas. No se cargaron datos.

La comparación no destructiva de `prisma db pull --print` confirma las entidades/tablas y columnas, pero detecta una discrepancia de nulabilidad relacional en seis relaciones de `Patient`: `sexoCatalogo`, `entidadNacimiento`, `entidadResidencia`, `municipioResidencia`, `localidadResidencia` y `nacionalidadCatalogo` son opcionales en `schema.prisma`, aunque sus columnas FK escalares y restricciones PostgreSQL son NOT NULL. Es diferencia de cardinalidad expresada en Prisma, no diferencia de nulabilidad de las columnas. No se alteró el esquema. Revisar antes de generar cambios posteriores.

Permisos: `clinicwise_app` conserva DML en tablas de negocio y uso de secuencias, sin privilegios de creación de bases/esquemas ni acceso a la shadow. Se revocaron y verificaron sus privilegios explícitos sobre `_prisma_migrations`; el migrador conserva DDL sobre las dos bases autorizadas sin ser superusuario/CREATEDB/CREATEROLE.

Validaciones: `prisma validate`, `npm run typecheck`, `npm run lint` y `npm run build` finalizaron con código 0. Lint no reportó errores y avisó que `next lint` está obsoleto. Build compiló, pero advirtió imports opcionales no resueltos `@opentelemetry/exporter-jaeger` y `@genkit-ai/firebase` por el flujo de resolución de conflicto Genkit. Next.js 15.5.14 está iniciado con bind verificado `127.0.0.1:9002`; `GET /` y `GET /admin` respondieron 200. El código de `admin-client.tsx` contiene el formulario de inicio de sesión, aunque no se dispuso de navegador para verificar la interacción hidratada. URL: `http://127.0.0.1:9002/`. El proceso se mantiene activo para revisión manual; detener con Ctrl+C en la terminal iniciada por esta recuperación o `Stop-Process -Id 45264` en PowerShell (PID observado del listener). ECE permanece `ENABLE_ECE=false`; no se invocaron rutas ECE de establecimiento/catálogos ni servicios externos.

Autenticación inicial pendiente de CW-R1-A3: revisión estática identifica `scripts/create-admin.js`, que inserta rol ADMIN y aplica bcrypt cost 10, pero recibe la contraseña como argumento de proceso. No ejecutar con contraseña real en la línea de comandos; antes de crear cuenta, diseñar una invocación segura que no exponga el secreto en historial/telemetría. No se creó ningún usuario.

El código funcional, `schema.prisma`, las nueve migraciones PostgreSQL, `package.json` y `package-lock.json` permanecieron intactos. Se actualizaron únicamente los tres documentos de recuperación. `MANIFIESTO_SHA256.txt` permanece intacto. CW-H24 y CW-H25 siguen abiertos; se agrega CW-H26 por discrepancia de opcionalidad relacional indicada arriba. Dictamen: CW_R1A2_LISTA_CON_OBSERVACIONES. No inicia CW-R1-A3 automáticamente.

## Avance CW-R1-A3 (2026-12-03; incompleto por paso interactivo)

Preflight: ruta oficial, HEAD `4e8db09dff2c7360b16e02739b555a895da0a9fb`, rama `main`, índice SHA-256 `8a99f56bd3599f16165eb30aa3c8c626923a7d63855907a5b97b98c6c6dea2b`, PostgreSQL healthy del proyecto exclusivo y Next HTTP 200 en loopback `127.0.0.1:9002`. `clinicwise_recovery` tiene 9 migraciones completas y cero filas en User, Doctor, Room, Booking, Session, Patient, MedicalRecord y Establishment. El conteo SQL corregido y los conteos por Prisma coincidieron. Los hashes individuales de `package.json`, lockfile y esquema coinciden con A1-R1. La fuente continúa fuera del índice Git (0 archivos rastreados; 26 entradas no rastreadas antes de esta etapa); no se alteró HEAD ni el índice.

Modelos revisados: `User.role` es String y la lógica de autorización distingue `ADMIN`/`DOCTOR`; superadministración es el booleano `isSuperAdmin` (también existe `canManageAdmins`). `UserRole`/`Role` es una relación separada. `Doctor.userId` es requerido y único, por lo que cada colaborador Doctor tiene una cuenta de acceso. `StaffType` admite exactamente `Profesional`, `PracticasProfesionales`, `ServicioSocial` y `PersonalInterno`; cédula/licencia requerida para `Profesional`. Hash bcrypt cost 10. Sesión aleatoria persistida, cookie httpOnly, expiración de 1 día e inactividad de 240 minutos. El acceso /admin contiene el formulario; no hay una ruta /login separada.

Sin sesión, `GET /api/auth/me`, GET /api/rooms, /api/doctors, /api/bookings y POST a rooms, bookings y bookings/status respondieron 401; POST logout respondió 200. No se probaron credenciales válidas/inválidas, sesión autenticada, CRUD ni ocupaciones porque todavía no hay una cuenta; no se crearon usuarios ni fixtures. Se revisó `scripts/smoke-api.ps1` sin ejecutarlo: inicia un servidor en puerto 9010, modifica settings/datos, transmite contraseña mediante argumentos y elimina reservas/colaborador/consultorio durante limpieza; no es apropiado para este escenario. También se revisaron `create-admin.js`, `promote-super.js` y `seed-bookings.js`; no se ejecutaron.

Se agregó `scripts/cw-r1-a3-create-superadmin.js`, auxiliar no funcional, sintaxis verificada con `node --check`, pero no ejecutado. Acepta contraseña solo por stdin, restringe host/puerto/base y rol efectivos a `127.0.0.1:54332`, `clinicwise_recovery`, `clinicwise_app`, valida política mínima, no sobrescribe duplicados y crea exclusivamente `cw-superadmin@clinicwise.test` con rol ADMIN y banderas superadmin. No imprime ni persiste la clave. Acción manual pendiente: ejecutar desde PowerShell en la raíz del proyecto:

```powershell
$secure = Read-Host 'Contraseña nueva para el superadministrador de pruebas' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $plain | node .\scripts\cw-r1-a3-create-superadmin.js
  if ($LASTEXITCODE -ne 0) { throw 'No se creó la cuenta de prueba.' }
} finally {
  if ($ptr) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
  $plain = $null
  if ($secure) { $secure.Dispose() }
}
```

Después, iniciar sesión en `http://127.0.0.1:9002/admin` y autorizar el siguiente paso para pruebas autenticadas/datos ficticios. Navegador no disponible; verificación visual pendiente. Next permanece activo con listener observado PID 45264. `ENABLE_ECE=false`; no se consultaron Firebase, Gemini, GitHub, PostgreSQL histórico ni SQLite. No se modificaron `src/`, esquema, migraciones, manifiesto ni dependencias. El auxiliar y este registro son los únicos archivos nuevos/modificados por A3 hasta ahora.

## Cierre CW-R1-A3-R1 (2026-12-03)

El propietario confirmó la creación y acceso visual del superadministrador existente. Su id `cmx7osvii0000ucb4qit98dmt` conserva `role=ADMIN`, `isSuperAdmin=true`; su contraseña no fue leída ni modificada. Preflight confirmó `clinicwise_recovery`, rol `clinicwise_app`, Next en loopback, 9 migraciones completas y código/esquema/dependencias con los hashes registrados. Estado inicial operativo: 1 superadmin, 0 colaboradores, 0 consultorios, 0 reservas, 1 sesión del propietario; pacientes, expedientes y establecimientos en cero.

La navegación reportada por el propietario a Establecimiento coincide con 6 filas en `CatTipoEstablecimiento`, cero filas en los otros siete catálogos ECE y cero establecimientos/pacientes/expedientes/documentos/auditoría. Evidencia de servidor: GET `/api/ece/catalogs/tipo-establecimiento` respondió 200; GET `/api/ece/establishment` respondió 200 vacío; `/api/ece/catalogs/base`, municipios y localidades respondieron 403 con ECE desactivado. En código, el GET `tipo-establecimiento` ejecuta `createMany` con seis valores por defecto cuando el catálogo está vacío, sin consultar el flag ECE. Esto confirma la siembra de catálogo al visitar esa pantalla y reproduce CW-H24; no se crearon datos clínicos ni establecimiento.

El auxiliar `scripts/cw-r1-a3-r1-functional-check.js` pasó por API local: rechazo de contraseña incorrecta (401) y login correcto; validación de sesión ADMIN; POST de configuración superadmin denegado al ADMIN (403); tipo de personal inválido y profesional sin licencia rechazados (400); cinco altas de colaboradores y una edición; cuatro altas y una edición de consultorios; seis reservas del 3, 4 y 5 de diciembre de 2026; dos conflictos secuenciales (consultorio y colaborador) rechazados (409); estados confirmed → in_use → done y cancelled; GET agenda conservó seis; logout revocó sesión. Tras observación del primer check CSV, el auxiliar de continuación repitió la comprobación con cuerpo exacto y Content-Type `text/csv; charset=utf-8`, resultado 200.

El auxiliar `scripts/cw-r1-a3-r1-continue-check.js` renovó únicamente contraseñas aleatorias de las cuentas ficticias del test en memoria, no la contraseña del superadmin; autenticó un perfil DOCTOR. El perfil obtuvo lectura de consultorios y de sus 3 reservas, pero recibió 403 al listar colaboradores, crear consultorio, cambiar reserva ajena o crear reserva para otro colaborador. Logout de DOCTOR y ADMIN invalidó ambas sesiones. Las claves aleatorias no se imprimieron ni guardaron; la base conserva hashes bcrypt. Al cierre permanecía solo la sesión del propietario.

Inventario final ficticio (IDs para distinguir fixtures; correos bajo `.test`):

| Tipo | Identificador | Nombre/correo de prueba |
|---|---|---|
| ADMIN adicional | `cmx7rvid500005x0etb26ez9k` | `cw-admin-r1-a3@clinicwise.test` |
| Profesional | `cmx7rvl41000fu11wlg21o7sq` | `cw-a3-r1-profesional-01@clinicwise.test` — PRUEBA CW-R1-A3-R1 Profesional Uno Editado |
| Profesional | `cmx7rvlid000ju11wpk0upkuj` | `cw-a3-r1-profesional-02@clinicwise.test` — PRUEBA CW-R1-A3-R1 Profesional Dos |
| Prácticas profesionales | `cmx7rvlx3000nu11weu18xbsz` | `cw-a3-r1-practicante@clinicwise.test` |
| Servicio social | `cmx7rvmaz000ru11wxs0wy25i` | `cw-a3-r1-servicio-social@clinicwise.test` |
| Personal interno | `cmx7rvmog000vu11wtockffgg` | `cw-a3-r1-personal-interno@clinicwise.test` |

Cuatro consultorios: `cmx7rvnos000xu11wudi5ydih` (01 Editado), `cmx7rvo24000yu11wfjls3lo4` (02), `cmx7rvof8000zu11w2d73p81k` (03), `cmx7rvorq0010u11wsdsaw7sk` (04). Seis reservas: `cmx7rvpur0012u11wrcs1wfog` (12-03 done), `cmx7rvq7n0014u11wqo9hbqiq` (12-03 cancelled), `cmx7rvqkc0016u11w982f9zih` y `cmx7rvqxv0018u11w3klxu3dr` (12-04 confirmed), `cmx7rvra2001au11wva5gntwt` y `cmx7rvrog001cu11w5d427gml` (12-05 confirmed). Conteos finales: 7 users (2 ADMIN incluyendo superadmin, 5 DOCTOR), 5 Doctor por tipo (2 Profesional, 1 de cada otro tipo), 4 Room, 6 Booking, 1 Session del propietario; 0 Patient, MedicalRecord, ClinicalDocument, AuditEvent y Establishment.

Limitaciones: no hubo navegador automatizable ni capturas; el propietario confirmó previamente las vistas principales. La agenda se verificó por API, no visualmente. La detección de traslapes fue secuencial únicamente; no se probaron carreras concurrentes. El API solo exige que la licencia profesional no esté vacía, no valida formato o vigencia. La transición de estado no impone una máquina de estados. No se borró ningún fixture. Los auxiliares quedaron como archivos no rastreados; no ejecutar otra vez el primer runner (requiere base inicial vacía). El runner de continuación solo se debe usar si se autoriza repetir pruebas sobre las mismas cuentas de prueba.

Archivos nuevos de A3-R1: `scripts/cw-r1-a3-r1-functional-check.js`, `scripts/cw-r1-a3-r1-continue-check.js`. Actualizados: documentación de recuperación y registro de hallazgos. Sin cambios en `src/`, esquema, migraciones, package manifests, Git, ECE clínico o infraestructura histórica. Mantener el servidor activo en `http://127.0.0.1:9002/` para revisión. CW-H24 a CW-H29 continúan abiertos; H24 se reproduce por la siembra de catálogo anterior.

## Cierre candidato CW-R1-GIT-C1-R1 (2026-12-03)

Se retiraron del candidato las configuraciones históricas con credenciales, configuraciones PM2, scripts operativos no revisados, SQL temporales y 148 duplicados documentales, previa verificación de copias preservadas. Los hashes, clasificación y referencias de preservación están en `CW-R1-GIT-C1R1-MANIFEST.csv`. No se ejecutó ninguno de esos archivos. Las referencias a comandos/scripts en secciones anteriores describen eventos históricos y no son instrucciones vigentes.

El `package.json` retiene únicamente comandos de desarrollo/build/typecheck/lint/Prisma revisados; el cambio se limita a `scripts`. Las dependencias y el lockfile no cambiaron. CW-CFG-MJ03 distingue requisito confirmado de opciones técnicas propuestas. CW-SEC-01 queda en el plan como etapa P0 propuesta antes de M01/M02; no se seleccionaron versiones ni se actualizaron componentes.
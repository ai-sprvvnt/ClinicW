# CW-R1-GIT-B — candidato local para auditoría

## Identidad y alcance

- Estado: candidato local no oficial; no está preparado para publicación.
- Rama: `recovery/cw-r1-baseline`.
- Base: `clinic/dev` en `f2bda107919a3f6a758cbe9f30d58e7c0920d484`.
- El candidato se creó desde el respaldo local verificado; no se contactó GitHub.
- No se prepararon archivos para staging ni se crearon commits.
- La copia no reemplaza `Concultorios_clinica` ni las fuentes históricas.

## Decisiones vigentes de producto

### Confirmadas

- M01, gestión de espacios, y M02, gestión de colaboradores, son prioridades principales.
- Agenda y reservas se integran al flujo operativo.
- CW-M01-MJ01, plano interactivo, queda como mejora futura aprobada.
- ECE se preserva, continúa desactivado (`ENABLE_ECE=false`) y queda fuera de la primera fase de ampliación.
- La configuración local de recuperación usa infraestructura independiente. No usar el `docker-compose.yml` histórico.

### CW-CFG-MJ03 — identidad institucional configurable

Requerimiento confirmado: el nombre visible de la aplicación debe ser configurable para que CIDINCA muestre CIDINCA en lugar de ClinicWise y otras instituciones definan su identidad sin modificar código. Las opciones técnicas siguen propuestas: aprovechar Branding y evaluar una fuente central persistente para nombre, logotipo, favicon, títulos, colores e informes; prioridad propuesta P1 antes de producción. ClinicWise puede mantenerse como nombre técnico. No se aprueba multiinstitución desde una instancia ni se implementa en esta etapa.

### Fases posteriores

- Inteligencia operativa: fase posterior.
- Continuación del ECE: fase posterior, sujeta al alcance institucional.
- Gestión administrativa y financiera: fase futura.

## Recuperación funcional y observaciones

El propietario confirmó visualmente inicio de sesión administrativo, panel, consultorios, colaboradores, Branding, Establecimiento y Agenda con y sin datos de prueba. CW-R1-A3-R1 reportó comprobaciones API de operaciones básicas; este candidato no vuelve a ejecutar pruebas.

Hallazgos abiertos conservados: CW-H24 (aislamiento ECE incompleto por feature flag), CW-H25 (51 vulnerabilidades reportadas por npm en la instalación recuperada: 30 moderadas, 16 altas y 5 críticas; prioridad antes de producción), CW-H26, CW-H27 (dependencias opcionales Genkit ausentes y advertencias), CW-H28 (`next lint` obsoleto) y CW-H29 (script administrativo histórico recibe contraseña en argumentos de proceso). No se remedian aquí; su estado actual debe confirmarse en la auditoría técnica.

Observaciones UX pendientes: separar claramente disponibilidad actual, reservas futuras y estado operativo; ajustar los mensajes de Agenda al periodo seleccionado.

## Reconciliación y exclusiones

- `src/`, `prisma/schema.prisma`, migraciones, `package.json`, `package-lock.json`, recursos públicos y configuración de recuperación se incorporaron desde el workspace. El código de `src/` coincide por SHA-256 con el workspace en 147/147 archivos inspeccionados.
- `docker/compose.cw-recovery.yaml` y `.env.example` corresponden a configuración local sin copiar el `.env` operativo. Verificar variables y placeholders antes de usar esta plantilla en otra máquina.
- La documentación `.agents` histórica se conserva en `docs/recovery/historical-agents/` como referencia; la copia anidada duplicada `from-clinic-dev/` fue retirada. Nunca es instrucción vigente para Orca.
- La copia del Compose histórico con credencial literal fue retirada del candidato tras verificar su preservación en respaldo/fuentes; hash SHA-256 registrado en el manifiesto C1-R1. El Compose saneado del workspace se excluyó por apuntar a la infraestructura histórica. No usar ninguna versión histórica.
- Las dos configuraciones PM2 históricas fueron retiradas del candidato tras verificar copias en fuentes/respaldo. No son operativas.
- Se retiraron solamente del árbol candidato artefactos locales/temporales: `.pm2/`, `.idx/`, `.modified`, `studio.code-workspace`, logs, SQL temporal y configuraciones PM2 de la raíz. No se alteraron sus fuentes originales ni commits.
- `.env*` operativos, bases locales, logs, archivos SQLite, `.next`, `node_modules`, cachés, archivos zip y bundles no forman parte del árbol candidato.
- `MANIFIESTO_SHA256.txt` se conserva como evidencia recibida; no se regeneró.

## Seguridad y publicación

El historial Git contiene la configuración Firebase histórica previamente autorizada para preservación local. No se verificó ni utilizó. El historial y el candidato se mantienen estrictamente locales. No se certifica saneamiento completo de secretos y no se autoriza publicar referencias. La revisión heurística del contenido seleccionado encontró placeholders y una contraseña temporal generada por el script smoke, sin credencial literal confirmada; esta revisión no sustituye un escaneo especializado.

## Grupos propuestos para auditoría posterior

- G01 — código recuperado y desarrollo ECE.
- G02 — infraestructura local saneada y scripts individualmente revisados; scripts con limpieza, siembra o efectos laterales deben permanecer excluidos hasta revisión.
- G03 — exclusión de artefactos rastreados/locales indicada en el diff, sin reescribir historial.
- G04 — documentación, decisiones y plan maestro.

No hay staging ni commits preparados. Las referencias `origin/*` son datos locales copiados del respaldo, no estado remoto actualizado.
Manifiesto de contenido por ruta: `docs/recovery/CW-R1-GIT-B-MANIFEST.csv`. Incluye clasificación, recomendación de staging futuro, tamaño y SHA-256; no se ha preparado staging.

## Resultado de construcción y validación (3 de diciembre de 2026)

- Copia del respaldo: Robocopy con copia de datos/atributos/fechas, sin `/MIR`; copia del workspace mediante overlay con `.git` excluido. En las observaciones preflight y postflight, los HEAD y conteos de filas de estado se mantuvieron iguales (workspace: 392; histórico y respaldo: 221 cada uno). El contenido histórico y el respaldo difieren en cuatro archivos de archivo ya identificados: `.agents.zip` y `.pm2.zip` solo en `clinic`; `clinic.bundle` y `src/app/api/ece.zip` solo en el respaldo. No se emitieron escrituras a las fuentes. No se guardó un manifiesto hash previo independiente; el control de contenido final compara las rutas elegibles actuales del workspace con el candidato.
- La metadata Git final proviene exclusivamente del respaldo: el hash del índice coincide, no existe `objects/info/alternates` y se utilizó copia de archivos, sin hardlinks. Se creó la rama desde el HEAD histórico; permanecen los 26 commits, ramas, referencias cacheadas y etiqueta.
- Incidente resuelto durante la preparación: una exclusión inicial de Robocopy trató `.git` como nombre de archivo y permitió copiar la metadata del workspace. Se detectó antes de continuar, se sustituyó `.git` solo dentro del candidato desde el respaldo y se volvió a crear la rama. La metadata del workspace original no se tocó.
- Comparación final: 389 de 389 archivos elegibles del workspace coinciden byte a byte con el candidato; 147/147 archivos de `src/` coinciden. Las nueve migraciones PostgreSQL y los nueve archivos de respaldo SQLite coinciden con la fuente funcional. `package.json`, `package-lock.json`, esquema y Compose local también coinciden por SHA-256.
- Fotografía del cierre GIT-B: 23 rutas rastreadas eliminadas, 10 modificadas y 379 no rastreadas; no había staging. Este conteo es histórico y fue reconciliado en C1/C1-R1, no representa el estado final del candidato.
- `git fsck --full --no-reflogs` no reportó objetos corruptos; informó un blob y un commit dangling heredados del respaldo. Deben conservarse hasta revisión de objetos no alcanzables.
- No se encontraron `.env` operativos, bases de datos, logs, ZIP, bundles, dependencias ni compilaciones en el candidato. Se copió `.env.example` por separado. La revisión heurística encontró placeholders y una contraseña temporal generada por smoke; no certifica ausencia total de secretos.
- En GIT-B se incorporó el código fuente, ECE y documentación recuperados; esa fotografía inicial clasificó scripts peligrosos como HOLD. En C1-R1 los scripts y SQL operativos revisados se retiraron del árbol candidato tras verificar su preservación. Ninguno se ejecutó.
- Se registró el diff histórico/respaldo conocido: el histórico contiene `.agents.zip` y `.pm2.zip`; el respaldo contiene `clinic.bundle` y `src/app/api/ece.zip`. Ninguno se incorporó al candidato.
- Al cierre, los puertos 9002 y 54332 no tenían listeners. La inspección Docker y de líneas de comando de procesos quedó limitada por permisos locales; no se inició ni detuvo ningún servicio.

El manifiesto CSV lista el árbol candidato por ruta (excepto el propio CSV para evitar un hash autorreferencial), con grupo, recomendación de staging, tamaño y SHA-256. Las exclusiones que no forman parte del árbol se enumeran en esta documentación.

## Cierre CW-R1-GIT-C1-R1 (3 de diciembre de 2026)

- Se retiraron del árbol candidato las configuraciones históricas, scripts y SQL explícitamente clasificados; sus hashes y ubicaciones de preservación constan en CW-R1-GIT-C1R1-MANIFEST.csv. No se ejecutaron.
- package.json conserva identidad, versiones, dependencies y devDependencies. Solo se saneó scripts; package-lock.json no se modificó.
- La documentación histórica duplicada quedó en una sola ubicación canónica. AGENTS.md establece que es material de referencia, no instrucción operativa.
- CW-SEC-01 se incorporó como requerimiento confirmado con prioridad P0 propuesta. No se seleccionaron versiones ni se actualizaron componentes.
- El historial contiene secretos históricos; candidato estrictamente local. No se reescribió ni se certifica aptitud para publicación.

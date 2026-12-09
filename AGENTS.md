# ClinicWise — instrucciones vigentes

## Estado autorizado actual (2026-12-09)

- Baseline oficial: `recovery/cw-r1-baseline`, HEAD `61197a06070177f0b856b2a14ed2c151f6b19fb2`. La rama de trabajo es `feat/cw-sec-01-modernizacion`; mantener recovery intacta.
- CW-SEC-01C1, C2 y C3 están aceptadas para consolidación local conforme a G1-B. C1 validó Node 24.23.0 portable/npm 11.21.3; C2 retiró Genkit del núcleo y conserva el tombstone D1.1; C3 actualizó Next 16.5.1, React/DOM 19.3.1, Sharp 0.35.6, ESLint 10 y correcciones React Hooks. C3-R3 es el estado candidato aceptado.
- Candidato externo: `orca/artifacts/clinicwise/CW-SEC-01/candidate-app`; BUILD_ID `suipl2UunCSRmSHnCbPSd`. Las validaciones y regresiones certificadas se referencian en artefactos externos; no repetirlas sin cambio que las invalide.
- G1-A y G1-A-R1 completadas. G1-B incorpora solo los manifiestos aceptados y reconcilia seis documentos existentes. No incorporar las propuestas G04–G06 de G1-C. C4 no está autorizada ni iniciada.
- G1-B deja abiertos CW-H01, CW-H19 (intervalos inválidos), CW-H20, CW-H24, CW-H26 y CW-H30, además de vulnerabilidades residuales, seis advertencias ESLint justificadas, revisión específica del formulario visual de login y revisión de privacidad de solicitudes externas de avatares sintéticos. No declarar aptitud de producción.
- Preservar el incidente del journal suplementario informado en C3-R3. No afirmar defecto de autenticación por redirecciones sin evidencia.

El resto de las secciones de CW-SEC-01 que documentan dictámenes intermedios constituye una bitácora histórica; el estado vigente es el resumen anterior. Mantener sus fechas y resultados sin presentarlos como gates actuales.
## Seguridad, datos y operación

- Usar únicamente datos ficticios y credenciales nuevas de pruebas. No divulgar secretos ni datos clínicos.
- No consultar Firebase, Gemini, repositorios privados de GitHub, historial remoto ni bases o respaldos históricos sin autorización específica. Las consultas públicas de paquetes y avisos no autorizan contacto con esos servicios privados.
- Mantener servicios locales en loopback. No iniciar ni detener servicios, ejecutar scripts administrativos, instalar dependencias, acceder a bases existentes o modificar infraestructura sin autorización específica.
- No reutilizar contenedores, volúmenes, puertos ocupados ni roles históricos. No ejecutar reset, drop, `down -v` ni limpieza destructiva sobre recursos existentes.
- Revisar estáticamente scripts de instalación, lifecycle, limpieza, seeds y smoke antes de proponer su ejecución.
- No modificar código, esquema, migraciones, dependencias, Node global, PATH global, permisos, Git, infraestructura o datos salvo autorización específica.
- No realizar operaciones Git remotas, preparar staging, crear commits, publicar historial ni desplegar sin autorización explícita.
- Las consultas npm autorizadas para CW-SEC-01B1 deben usar `npm.cmd` y una caché temporal exclusiva con `--cache` por comando. No cambiar `.npmrc`, configuración global ni permisos del sistema.
- Conservar evidencia de comandos, versiones, hashes, fallos y limitaciones. Mantener intacto el baseline `recovery/cw-r1-baseline`.
- Durante CW-SEC-01B1 las modificaciones documentales se limitaron a los archivos enumerados en esa autorización. CW-SEC-01C0-A-R1 autorizó actualizar únicamente `AGENTS.md` y registrar la reconciliación/evidencias fuera del repositorio en `%USERPROFILE%\orca\artifacts\clinicwise\CW-SEC-01\C0A-R1-20261207`. C0-B quedó autorizada y cerrada en artifacts externos; toda etapa posterior requiere autorización propia.


## Bitácora histórica de CW-SEC-01 (dictámenes intermedios supersedidos)

## CW-SEC-01C0-B - bateria de regresion baseline

- Dictamen: `CW_SEC01C0B_LISTO_CON_OBSERVACIONES`. Entorno identificado, exportacion baseline y lockfile intactos; Node 22.21.0 y npm 10.9.4.
- Dos ejecuciones finales independientes completaron con codigo 0, sin errores ni omisiones de limpieza. Todas las tablas medidas volvieron a cero. Build reutilizado: `PqBP_nrf24yFe7LWEjkuB`; PostgreSQL baseline en loopback `127.0.0.1:55623`.
- Hallazgos reproducidos: intervalo `startMin >= endMin` aceptado; cinco pares concurrentes mostraron doble aceptacion en 4/5 pares en cada una de las dos corridas finales (CW-H01); el catalogo ECE agrega seis filas aunque ECE esta desactivado (CW-H24); Genkit respondio 500 sin clave y sin contactar Gemini.
- Pruebas visuales quedan `PENDIENTE_MANUAL`; guia en el directorio externo. El servicio temporal en `127.0.0.1:19104` se detuvo; PostgreSQL se dejo healthy. Puertos 9002 y 54332 no se usaron.
- Scripts, reportes y evidencia C0-B estan fuera del repositorio en `%USERPROFILE%\orca\artifacts\clinicwise\CW-SEC-01\regression\CW-SEC-01C0-B-20261207`. No se modifico codigo, esquema, migraciones ni dependencias, y no se preparo staging ni commit.
- PowerShell PID 14244 del primer intento se observo durante reconciliacion, pero estaba ausente en la comprobacion final. No quedo proceso Next ni listener HTTP baseline.
- No iniciar CW-SEC-01C1 sin autorizacion propia.

## CW-SEC-01C1 — cierre de compatibilidad Node 24

- Dictamen: `CW_SEC01C1_REQUIERE_AJUSTE_DE_ESTRATEGIA`. Runtime portable Node 24.23.0/npm 11.21.3 autenticado; Node global 22.21.0/npm 10.9.4 intactos.
- Candidato externo `.../CW-SEC-01/candidate-app` exporta 373/373 archivos del commit `61197a06070177f0b856b2a14ed2c151f6b19fb2`; lockfile intacto. npm ci, Prisma validate/generate, nueve migraciones, typecheck, lint, build nuevo (`ujMnRB7X-WOT8km1e-Ohk`) y smoke HTTP 4/4 completados.
- PostgreSQL candidato aislado y healthy en loopback `127.0.0.1:55624`; aplicación candidata detenida y puerto `19105` libre. Baseline `55623` no se tocó; el contenedor ya estaba `Exited (255)` desde `2026-12-08T14:07:58Z` antes de crear artefactos C1 (el reporte C0-B anterior indicaba healthy). No se intentó recuperarlo. Recovery intacta.
- La batería candidata se detuvo en setup: login válido responde 500 y la creación de colaborador recibe 401; C0-B baseline había respondido 200. Causa interna no demostrada, no se modificó código. Solo hubo una corrida parcial; no hay compatibilidad funcional aceptada ni permiso para C2.
- Fixtures propios limpiados; conteos verificados en cero. C0-B comparator controlado con 5 controles sintéticos. T14 continúa pendiente manual.
- Incidente de ejecución: `npm exec -- node -p` anunció e inició staging `node@26.14.0` en `_npx` de la caché C1 exclusiva; se interrumpió y se conservó. No hay binario, dependencia en candidate-app ni cambio de lockfile. No repetir esa forma de invocar Node.
- Informe/evidencias externos: `C:\Users\Felipe García\orca\artifacts\clinicwise\CW-SEC-01\C1-20261208\evidence\final-report.md`. No iniciar C2 hasta diagnóstico y decisión sobre el 500.
## CW-SEC-01C1-R1 — cierre (2026-12-08)
- Dictamen: `CW_SEC01C1_R1_RUNTIME_COMPATIBLE_LISTO_PARA_ACEPTACION`. La causa del login HTTP 500 fue el parser de `.env` del ejecutor externo C1 (`split(/\\r?\\n/)` no separaba CRLF); runner v3 lo corrigió sin tocar el producto. Con el mismo build Node 24, login sintético respondió 200 y generó cookie.
- Comparador externo v4 superó 5/5 controles; dos corridas candidatas completas comparadas con las dos corridas baseline, 20/20 casos, compatibles. CW-H01 persistió 4/5 pares en ambas; T14 sigue pendiente visual manual.
- Candidato Node 24.23.0/npm 11.21.3 intacto; dependencias, lockfile, código, esquema y migraciones sin cambios. PostgreSQL candidato healthy en loopback 55624; PostgreSQL baseline ya estaba Exited (255) previo a C1 y permanece intacto. App/inspector detenidos y puertos libres.
- Evidencia externa: `%USERPROFILE%/orca/artifacts/clinicwise/CW-SEC-01/C1-R1-20261208/evidence`. C2 no iniciada. Pin permanente de runtime continúa como propuesta, no aplicado.

## CW-SEC-01C2 — retirada Genkit (2026-12-08)
- Dictamen provisional: `CW_SEC01C2_REQUIERE_CORRECCIONES`. En el candidato externo se retiraron los flujos, route handler, dependencias Genkit y referencias activas de interfaz; lockfile reproducido con Node 24.23.0/npm 11.21.3, sin cambios de versiones conservadas. Prisma, nueve migraciones, typecheck, lint y build limpio pasaron; BUILD_ID `BwTmAJeg4X2g3xW8b6Vfv`; smoke 4/4.
- Una corrida completa de la batería se ejecutó y limpió sus fixtures, pero no satisface el contrato D1: POST a la ruta retirada devuelve 307 con y sin autenticación. La evidencia observada muestra que el `src/app/not-found.tsx` global redirige solicitudes sin sesión a `/` y con sesión a `/agenda`. Next documenta que el not-found raíz procesa URLs no asignadas; garantizar 404 requiere cambiar comportamiento global o añadir una capa de enrutamiento que excede la retirada estricta autorizada. No se cambió ese archivo ni se aceptó el 307. No se ejecutó una segunda corrida ni se declara C2 cerrada.
- Evidencia externa: `%USERPROFILE%/orca/artifacts/clinicwise/CW-SEC-01/C2-20261208`. Candidato modificado y PostgreSQL candidato preservados; proceso de aplicación detenido y puerto 19105 libre. Baseline PostgreSQL no se tocó. Se requiere decidir el alcance del 404 para continuar; no iniciar C3.

## CW-SEC-01C2-R1 — contrato de retirada D1.1 (2026-12-08)
- Dictamen: `CW_SEC01C2_R1_LISTA_CON_OBSERVACIONES`. Por autorización D1.1 se añadió solo un tombstone HTTP en `candidate-app/src/app/api/automated-conflict-resolution/route.ts`; no restaura Genkit ni modifica `not-found.tsx`. GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS devuelven 404 directo, JSON genérico, `Cache-Control: no-store`, sin `Location`; HEAD no tiene cuerpo. Las corridas comprobaron todos los métodos con y sin sesión sintética y conteos persistidos sin cambio.
- Typecheck, lint y build pasaron con Node 24.23.0/npm 11.21.3; BUILD_ID `6xRP3EyO8KDlY5a1PXkbu`. Smoke 4/4. Dos corridas completas, 20 casos cada una, comparador C1-R1 compatible; 12 PASS, 3 fallos preexistentes, 3 caracterizaciones, 1 cambio intencional D1/D1.1 y T14 pendiente manual. CW-H01 y CW-H24 siguen abiertos; no se corrigieron intervalos invertidos.
- Se verificó sin seguir redirecciones que rutas API y UI desconocidas siguen respondiendo 307 a `/` y que el contenido global `not-found.tsx` no cambió. Hallazgo nuevo externo `CW-H30`: 307 en rutas desconocidas; pendiente para evaluar en C3. El registro detallado está fuera del repo porque R1 autorizó modificar aquí solo este `AGENTS.md`.
- Dependencias y hashes C2 conservados: `package.json` `1024c461d7aeee90f92dd2d947f65e22f61ddfb5fe60dc608b23c038a49b7fce`; lockfile `06b76865d626b74be59e33934add1007b2d9016cc356ad90773520b81e916f32`. Auditorías C2 reutilizadas sin cambios de manifests. Fixtures R1 limpiadas; T14 fue revisada parcialmente con navegador Orca, permanece manual pendiente.
- Al cierre: app detenida, puerto 19105 libre; PostgreSQL candidato healthy solo en `127.0.0.1:55624`; PostgreSQL baseline permanece `Exited` desde antes de C2. Evidencia externa: `%USERPROFILE%/orca/artifacts/clinicwise/CW-SEC-01/C2-R1-20261208`. No iniciar C3 automáticamente.

## CW-SEC-01C3 — resultado de modernización Next/React/Sharp (2026-12-08)

- Dictamen: `CW_SEC01C3_REQUIERE_CORRECCIONES`. Next 16.5.1, React/React DOM 19.3.1 y Sharp 0.35.6 compilaron y pasaron smoke/regresión; `npm run lint` terminó con código 1 (26 errores, 6 warnings) tras activar reglas nuevas de `react-hooks`. Peer ranges de tres plugins aún declaran ESLint 9. No se ocultaron diagnósticos ni se modificó código funcional.
- C3 produjo BUILD_ID `O0rXB069olUoFhfwjC_zz`, smoke 4/4 y dos corridas C0-B completas de 20 casos sin regresiones nuevas no explicadas. T14 visual quedó ejecutada con datos sintéticos. CW-H01 sigue abierto; CW-H30 fue confirmado (rutas desconocidas HTTP 307 a `/`, sin cambiar not-found global).
- El estado C3 está preservado en `C:\Users\Felipe García\orca\artifacts\clinicwise\CW-SEC-01\C3-20261208`; no se recomienda iniciar C4 hasta resolver lint. Se generó diff acumulado respecto a `61197a06070177f0b856b2a14ed2c151f6b19fb2`.
- Para evitar dejar candidate-app en un estado no aceptado, se restauró el checkpoint C2: package/lock C2, SHA lock `06b76865d626b74be59e33934add1007b2d9016cc356ad90773520b81e916f32`; npm ci, Prisma generate, typecheck, lint y build restaurados terminaron con código 0. Build restaurado `L96HvoaF_Vju1T0qNttLR`. `.env` candidato se preservó; PostgreSQL candidato sigue healthy en `127.0.0.1:55624`, app detenida y `19105` libre.
- Node portable permanece en `24.23.0`/npm `11.21.3`; Node global `22.21.0`/npm `10.9.4` intactos. No se tocaron baseline, Prisma, migraciones, recursos ajenos ni dependencias del repo principal. Cero staged y sin commits.
- Incidente documental: un intento auxiliar sobrescribió un `fixture-journal.json` suplementario bajo `C2-T14-visual-20261208`; el contenido sobrescrito y sus entradas de reconstrucción se preservaron en la evidencia C3. El journal original exacto no se recuperó; observaciones y limpieza anteriores sí permanecen. No afecta el manifiesto certificado C2-R1; se informa explícitamente en el reporte C3.
- Informe y matriz C3: `C:\Users\Felipe García\orca\artifacts\clinicwise\CW-SEC-01\C3-20261208\final-report.md` y `matrix-CA-C3.json`. No iniciar C4 sin resolver y aprobar el criterio de lint.
## CW-SEC-01C3-R1 — 2026-12-08
- Estado: `CW_SEC01C3_R1_REQUIERE_DECISION_ESPECIFICA` antes de modificar el candidato.
- El snapshot C3, build y manifiestos certificados se verificaron; el candidato activo C2 no se modificó.
- ESLint 10.16.0 no satisface los peers publicados de los plugins React, Import y JSX Accessibility usados por la configuración C3. ESLint 9.39.5 es EOL desde 2026-08-06. Se requiere decisión sobre esperar peers compatibles, autorizar stack alternativo con equivalencia demostrada o aceptar ESLint 9 EOL.
- Evidencia nueva: `%USERPROFILE%\orca\artifacts\clinicwise\CW-SEC-01\C3-R1-20261208`. No se sobrescribieron evidencias certificadas.
- No se inició C4, no se preparó staging ni se creó commit.

## CW-SEC-01C3-R2 - 2026-12-08
- Dictamen: `CW_SEC01C3_R2_LISTO_CON_OBSERVACIONES`. El stack ESLint 10 Flat Config paso instalacion reproducible, lint sin errores, Prisma/typecheck/build, smoke HTTP y dos corridas completas de regresion. BUILD_ID final: `jh69Na6K7YXsn9ct_7qFy`.
- Se reconciliaron los diagnosticos originales: 26 errores (23 set-state-in-effect, 2 purity, 1 immutability) y 6 warnings (5 navegaciones Next, 1 react-hooks/incompatible-library en `booking-modal.tsx:72`). El reporte previo sumaba el warning como error; no existio error 27. Las cinco navegaciones y el warning de React Hook Form se conservan, sin bajar cobertura. React Compiler no fue habilitado.
- Dos corridas finales de 20 casos fueron compatibles con C2-R1; CW-H01 persiste. Controles sinteticos del comparador 4/4. La inspeccion visual de la portada no produjo errores de consola, pero el flujo Staff redirigio a `No autorizado` sin sesion; permanece pendiente la validacion manual autenticada de los componentes React modificados. T14 no es PASS.
- Auditoria final: 9 paquetes vulnerables (4 moderate, 4 high, 1 critical), incluyendo `cross-spawn`; sin remediacion fuera de alcance. Candidato app detenido, puerto 19105 libre; PostgreSQL candidato continua en 127.0.0.1:55624. Baseline, recovery, schema, migraciones y Node global intactos.
- Evidencia C3-R2: `%USERPROFILE%\orca\artifacts\clinicwise\CW-SEC-01\C3-R2-20261208`. Reporte y manifiesto externos. No iniciar C4 hasta resolver pendiente visual y aceptar las observaciones.## CW-SEC-01C3-R2 - 2026-12-08
- Dictamen: `CW_SEC01C3_R2_STACK_COMPATIBLE_NO_DISPONIBLE`. ESLint 10.16.0 ejecuta lint y el candidato pasa lint/typecheck/Prisma/build, smoke y dos corridas; no se acepta C3 porque no se demostró al mismo tiempo cero conflictos de peers y equivalencia completa.
- `eslint-config-next@16.5.1` resolvió con código 0 pero npm emitió ERESOLVE override para eslint-plugin-import@2.32.0, eslint-plugin-jsx-a11y@6.10.2 y eslint-plugin-react@7.37.5. La configuración explícita alternativa no tuvo conflictos, pero el conteo efectivo fue 17 reglas React anteriores activas frente a 14 de @eslint-react; siete reglas quedan sin sustituto demostrado. No usar ESLint 9, supresiones ni force.
- Lint explícito: 0 errores, 6 warnings (5 navegaciones y 1 `incompatible-library` en `booking-modal.tsx:72`). Los diagnósticos originales se reconciliaron: 26 errores y 6 warnings; el desglose previo sumaba 27 al contar el warning como error. Typecheck, Prisma, build `jh69Na6K7YXsn9ct_7qFy`, smoke y dos corridas de regresión pasaron; CW-H01 sigue abierto.
- Revisión visual parcial: portada sin errores de consola; Staff redirigió a `No autorizado` sin sesión. T14 visual autenticada permanece pendiente. Auditoría final: 9 vulnerabilidades (4 moderate, 4 high, 1 critical, cross-spawn); sin corrección fuera de alcance.
- Evidencia externa: `%USERPROFILE%\orca\artifacts\clinicwise\CW-SEC-01\C3-R2-20261208`. App detenida y puerto 19105 libre; PostgreSQL candidato activo en loopback 55624. Baseline, recovery, schema y migraciones intactos. No iniciar C4 hasta resolver equivalencia y revisión visual.
## CW-SEC-01C3-R3 - 2026-12-09
- Dictamen: `CW_SEC01C3_R3_FRAMEWORK_LISTO_PARA_ACEPTACION`; no iniciar C4 automáticamente.
- Se verificó el manifiesto C3-R2 de 810 archivos (SHA-256 `455921096ef30e8da71636622c192f361701eee2aab08a216cb0dfb9e7468ac0`). Candidato C3-R2 preservado; repositorio principal sin cambios funcionales, staged ni commits.
- Se evaluaron individualmente las siete reglas React sin mapeo: dos redundantes por TypeScript y cinco compensadas por controles AST/tipos específicos con positivos y negativos. Los controles externos R3 dieron PASS; deberán formar parte de las verificaciones futuras porque no son parte de `npm run lint`.
- Los 26 errores React de C3-R1 corresponden a 23 `set-state-in-effect`, 2 `purity` y 1 `immutability`; el diff C3-R2 contiene correcciones de código. No hubo cambios funcionales adicionales en R3. ESLint 10 final: 0 errores, 6 advertencias justificadas; React Compiler sigue desactivado.
- `cross-spawn` cambió solo transitivamente de 7.0.6 a 7.1.2 en el lockfile; `package.json` y versiones funcionales intactos. Se eliminaron 3 GHSA, incluido el crítico; auditoría comparable pasó de 9 paquetes/20 GHSA a 8 paquetes/17 GHSA (4 high, 4 moderate, 0 critical). No equivale a aptitud de producción.
- Validación final tras npm ci: Prisma, typecheck, lint, build y smoke correctos; BUILD_ID `suipl2UunCSRmSHnCbPSd`. Dos regresiones completas de 20 casos compatibles con C2-R1; comparador unificado 11/11 controles. CW-H01 persiste (4/5 y 5/5 pares con doble aceptación en ambas versiones).
- T14 autenticada se ejecutó mediante login API real y sesión HttpOnly; se revisaron vistas admin, espacios, colaboradores, agenda, reserva y conflicto secuencial. Fixtures propios eliminados y conteos en cero. Limitaciones: el formulario visual de login no fue accesible por redirección previa a `/doctor`; dos solicitudes de avatar sintético llegaron a `picsum.photos`/Fastly; no hubo solicitudes Genkit/Gemini.
- PostgreSQL candidato permanece healthy solo en loopback `127.0.0.1:55624`. Proceso Node 24 de app iniciado por R3 detenido tras verificación de identidad; puerto `19105` libre. PostgreSQL baseline/recovery no se modificaron.
- Informe y manifiesto externos: `%USERPROFILE%\orca\artifacts\clinicwise\CW-SEC-01\C3-R3-20261209`. No iniciar C4 sin aceptación posterior.
- Manifiesto autoritativo C3-R3: `evidence-manifest-final-v5.json`, 1702 entradas verificadas; SHA-256 `258c897eefe83eff9757ffdb7f64b452ce7f1ab8f03ca784a66f335c153ffcac` (artefactos externos).

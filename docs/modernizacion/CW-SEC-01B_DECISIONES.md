# CW-SEC-01B — Decisiones aprobadas

**Estado:** `CW_SEC01B_DECISIONES_ARQUITECTONICAS_APROBADAS`\
**Fecha de consolidación:** 2026-12-04\
**Rama:** `feat/cw-sec-01-modernizacion`\
**HEAD base:** `61197a06070177f0b856b2a14ed2c151f6b19fb2`

## Alcance de la aprobación

El propietario aprobó D1–D6 como decisiones de diseño. No autorizó instalaciones, actualizaciones, ejecución de pruebas, descargas, construcción de infraestructura o inicio de CW-SEC-01C0. Las versiones de la matriz son candidatos verificados en la fecha indicada; se comprobarán otra vez antes de cada grupo.

| ID | Decisión aprobada | Efecto para el diseño |
|---|---|---|
| D1 — Genkit | Retirar Genkit del núcleo operativo inicial y preservar íntegramente su desarrollo histórico en el baseline. Mantener la prevención determinista existente; diseñar después sugerencias basadas en reglas y consultas reales. | C2 posterior debe revisar paquetes, transitivas, ruta/flow, scripts, variables, documentación y respuestas mock. No retirar ECE ni otra funcionalidad. No retirar todavía ningún elemento. |
| D2 — Node.js | Adoptar Node.js 24 LTS portable Windows x64, conservar Node global y usar el npm incluido. | Candidato fechado: Node `24.22.3`, npm `11.19.1`. ZIP oficial `node-v24.22.3-win-x64.zip`, SHA-256 `e612af99f626ab415ea225af6bce5c971feb448cb5cae250bb1c3fa50c5f7d9f`. La firma de `SHASUMS256.txt` y hash se verificarán antes de una descarga futura. No descargar en B1. |
| D3 — Infraestructura | Aprobar el diseño de dos entornos independientes: baseline y candidato, con bases, volúmenes, credenciales y configuración propios. Se pueden ejecutar secuencialmente. | C0 requiere dos proyectos Docker exclusivos, datos ficticios, credenciales nuevas, puertos loopback validados y recursos que no compartan volúmenes. No construir ahora. |
| D4 — Next.js | Migrar de forma controlada directamente a Next.js 16 estable después de verificar el baseline. Next 15 parcheado es alternativa solo ante bloqueo técnico o necesidad de seguridad documentada. | Candidato estable consultado: `next@16.5.0`. Mantener React/React DOM alineados; revisar Sharp, ESLint y transitivas. No ejecutar ambas rutas obligatoriamente. |
| D5 — Persistencia | Migrar a Prisma 7 estable; conservar PostgreSQL major 16. Preservar nueve migraciones PostgreSQL históricas y migraciones SQLite archivadas. CW-H26 queda como decisión independiente. | Candidatos: `prisma@7.10.1`, `@prisma/client@7.10.1`, `@prisma/adapter-pg@7.10.1`, `pg@8.23.1`, PostgreSQL `16.16`. No corregir cardinalidades ni generar migraciones funcionales por efecto colateral. |
| D6 — Interfaz | Conservar Tailwind 3 inicialmente. Actualizar librerías visuales cuando lo requiera seguridad/compatibilidad; evaluar Tailwind 4 en desarrollo funcional salvo necesidad técnica justificada. | Mantener `tailwindcss@3.4.17`; separar posibles cambios de pipeline, navegadores y aspecto visual de la modernización de seguridad. |

## Evidencia de decisión y límites

- La captura npm B1 usó Node `v22.21.0`, npm `10.9.4`, el `package-lock.json` con SHA-256 `5bac88695b458b1771a319e495444ad17e1c139112f2115e13fb15d60bc717a8` y una caché temporal exclusiva fuera del repositorio.
- Las capturas completas reportaron 51 entradas de paquete vulnerables en el árbol completo (114 GHSA únicos) y 45 en producción (109 GHSA únicos). El informe 01A recibido reportaba 78 y 63; al faltar sus JSON originales, esas cifras no se pueden reconciliar advisory por advisory todavía. El detalle B1 se conserva en el directorio temporal identificado en `CW-SEC-01B_MATRIZ_TECNOLOGICA.md`.
- Los conteos son paquetes reportados por npm, no incidentes. La pertenencia de un paquete a un rango vulnerable no demuestra explotación; la aplicabilidad depende de la ruta activa y configuración.
- C0 y todas las etapas posteriores requieren autorización propia. No interpretar esta aprobación como permiso para iniciar servicios, obtener imágenes/runtimes, correr `npm ci`, migraciones o pruebas.

## Referencias oficiales consultadas el 2026-12-04

- Node LTS y archivo oficial: [releases](https://nodejs.org/en/about/previous-releases), [Node 24.22.3 y SHASUMS](https://nodejs.org/en/download/archive/v24.22.3).
- Next: [política LTS](https://nextjs.org/support-policy), [guía de migración a 16](https://nextjs.org/docs/app/guides/upgrading/version-16), [advisories](https://github.com/vercel/next.js/security/advisories).
- Prisma: [requisitos v7](https://www.prisma.io/docs/orm/v7/reference/system-requirements), [guía de upgrade v7](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7), [soporte](https://www.prisma.io/docs/versioning-and-support).
- PostgreSQL: [versiones y soporte](https://www.postgresql.org/support/versioning/), [release 16.16](https://www.postgresql.org/docs/release/16.16/).


## Reconciliación de decisiones — estado ejecutado al 2026-12-09

La tabla D1–D6 anterior conserva versiones/propuestas consultadas el 2026-12-04, no el inventario actual. C1 aceptó Node 24.23.0 portable/npm 11.21.3 sin cambiar Node global; C2 retiró Genkit del núcleo y conservó D1.1 como tombstone 404; C3 aceptó Next 16.5.1, React/DOM 19.3.1, Sharp 0.35.6 y ESLint 10.16.0. Prisma sigue 5.22.0/PostgreSQL 16.16; nueve migraciones intactas. D5/Prisma 7 no se ejecutó y C4 no está autorizada. Tailwind 3 permanece.

### Decisiones complementarias aceptadas

- **D1.1:** route antiguo como manejador mínimo 404; no restaura Genkit ni altera not-found global.
- **D4.1:** correcciones React Hooks localizadas por diagnósticos, preservando comportamiento y reglas de negocio.
- **D4.2:** Flat Config explícito con ESLint 10 y comprobación de cobertura; ESLint 9 EOL no es solución.
- **D4.3:** permite controles compensatorios por regla no mapeada, con riesgo residual explícito; no admite pérdidas implícitas.

C3-R3 fue aceptada con observaciones: ocho paquetes/17 GHSA residuales (4 altos, 4 moderados), seis warnings justificadas y hallazgos registrados en `REGISTRO_HALLAZGOS.md`; no implica aptitud de producción. Pin permanente Node, `check:quality`, adaptación portable de controles y regresión versionable son propuestas G1-C, no implementadas. C4 y G1-C requieren autorización propia.

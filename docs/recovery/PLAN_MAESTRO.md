# Plan maestro — operación CIDINCA

Objetivo inmediato: recuperar aplicación en entorno local aislado y preparar MVP de espacios y colaboradores para mudanza. No se ha confirmado fecha de mudanza ni catálogo final.

| Etapa | Alcance | Estado |
|---|---|---|
| CW-R0-D3 | Paquete candidato y trazabilidad | Entregado para revisión |
| CW-R1-GIT | Reconciliación y auditoría del baseline local | Candidato local en auditoría de cierre; sin staging ni commits |
| CW-R1-A | Recuperación local núcleo operativo | recuperación funcional completada con observaciones; API verificada y vistas principales confirmadas por el propietario |
| CW-R2 | Auditoría funcional y seguridad transversal | Pendiente |
| CW-R3 | Requisitos de nuevas instalaciones | Pendiente |
| CW-R4-A/B/C | Diseño espacios, colaboradores e integración | Pendiente |
| CW-R5 | Implementación y pruebas MVP | Pendiente |
| CW-R6 | Despliegue inicial | Pendiente |
| CW-R7 | Inteligencia operativa y mejoras | Pendiente |
| CW-R8 | ECE (incluye validación CW-R1-B diferida) | Pendiente |
| CW-R9 | Administración y finanzas | Futuro |


## Secuencia de recuperación y seguridad

1. Consolidar y validar el baseline Git local (`CW-R1-GIT-C1/C1-R1`). La reconciliación remota con GitHub no es requisito previo para continuar localmente.
2. Ejecutar `CW-SEC-01` antes del desarrollo funcional de M01 y M02.
3. Continuar con diseño y desarrollo de M01/M02 después de cerrar la auditoría y actualización controlada de seguridad.

### CW-SEC-01 — Modernización tecnológica y seguridad de dependencias

Requerimiento confirmado; prioridad **P0 propuesta**. No se seleccionan versiones objetivo durante C1-R1 ni se actualizan componentes en esta etapa.

Subetapas:

- CW-SEC-01A: inventario y auditoría de seguridad.
- CW-SEC-01B: diseño y selección de versiones objetivo.
- CW-SEC-01C: actualización controlada por grupos tecnológicos.
- CW-SEC-01D: pruebas de regresión.
- CW-SEC-01E: auditoría de cierre y documentación.

Alcance: Node.js, npm, Next.js, React/React DOM, TypeScript, Prisma CLI/Client, PostgreSQL, Docker/Compose, dependencias directas/transitivas, herramientas de compilación/desarrollo y componentes innecesarios, duplicados o abandonados; avisos oficiales de seguridad, compatibilidad/soporte, inventario de componentes y regresión.

Objetivos propuestos: cero vulnerabilidades críticas/altas aplicables a producción sin tratamiento aprobado; runtime Node.js LTS soportado y actualizado; dependencias directas revisadas; instalación reproducible; typecheck, lint y build satisfactorios; pruebas de autenticación, espacios, colaboradores y reservas; ausencia de regresiones de persistencia. Toda excepción requiere impacto, mitigación y tratamiento documentados.

Incorporar CW-H25, CW-H27, CW-H28 y CW-H29 en las subetapas correspondientes. No aplicar actualizaciones automáticas ni `npm audit fix` como sustituto de la revisión.
M01: catálogo y tipos de espacios, disponibilidad, reservas, prevención de traslapes, ocupación, calendario y horarios; recurrencias, capacidad, mantenimiento y asignaciones a validar. M02: directorio, roles, altas/bajas, disponibilidad, asignaciones y conflictos; perfiles académicos, supervisión y horas de servicio social a validar. M01/M02 son prioridades confirmadas; cada función concreta sigue propuesta. No ampliar ECE durante MVP.

Backlog aprobado: CW-M01-MJ01 plano interactivo P2. Dependencia: M01 estable y plano real validado. No bloqueante.

KPIs propuestos: ocupación real = horas efectivamente usadas / horas disponibles; uso reservado = horas reservadas / horas disponibles; cancelaciones = reservas canceladas / total de reservas; inasistencia = reservas no utilizadas / reservas elegibles; conflictos = intentos rechazados por traslape; horas por colaborador. Definir denominadores, estados, zona horaria y captura real antes de medir. Sin metas hasta establecer línea base.

## CW-CFG-MJ03 — identidad institucional configurable

Requerimiento confirmado: el nombre visible debe configurarse para que CIDINCA use su identidad en lugar de ClinicWise y otras instituciones puedan definir la suya sin cambiar código. Propuestas técnicas pendientes: aprovechar Branding; fuente central persistente; nombre, logotipo, favicon, colores, títulos y reportes; prioridad P1 antes de producción. ClinicWise puede mantenerse como nombre técnico. No se autoriza arquitectura multiinstitución desde una instancia ni implementación en esta fase.

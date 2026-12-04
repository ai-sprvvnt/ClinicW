# Configuración histórica de servidor — retirada

Este documento describe un procedimiento histórico que podía enlazar el servicio a `0.0.0.0`, crear tareas programadas y abrir reglas de firewall. No es un procedimiento vigente y sus scripts fueron retirados del candidato.

La recuperación local se documenta en `docs/recovery/CW-R1_RECUPERACION_LOCAL.md`. Mantener Next.js en `127.0.0.1:9002` y PostgreSQL en el puerto de loopback aprobado. No crear tareas programadas ni modificar firewall como parte de la recuperación.

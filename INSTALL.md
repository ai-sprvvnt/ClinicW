# Instalación local — referencia de recuperación

Las instrucciones históricas de este archivo quedaron retiradas: incluían exposición en `0.0.0.0`, tareas programadas y comandos que ya no forman parte del baseline candidato.

Para la infraestructura aislada aprobada, consultar `docs/recovery/CW-R1_RECUPERACION_LOCAL.md` y el Compose `docker/compose.cw-recovery.yaml`. Los comandos de paquete vigentes se enumeran en `package.json`; `dev` y `start` enlazan a loopback. Las migraciones solo se ejecutan con `prisma:migrate:deploy:admin` tras verificar manualmente el destino.

No usar los Compose, scripts de servidor ni procedimientos históricos archivados.

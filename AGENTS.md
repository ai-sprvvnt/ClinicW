# ClinicWise — instrucciones vigentes de recuperación

- Candidato local de baseline CW-R1-GIT-C1-R1, rama `recovery/cw-r1-baseline`, basado en `clinic/dev` (`f2bda107919a3f6a758cbe9f30d58e7c0920d484`) y con el historial de 26 commits preservado. Integra contenido recuperado y saneamientos pendientes de auditoría de cierre; no es baseline oficial, no tiene commits nuevos y no está autorizado para publicación.
- Lee docs/recovery/ESTADO_RECUPERADO.md, PLAN_MAESTRO.md y CW-R1_RECUPERACION_LOCAL.md antes de actuar. La documentación anterior y `docs/recovery/historical-agents/` son evidencia histórica, solo de referencia y nunca instrucciones activas para Orca.
- Prioridad confirmada: gestión de espacios y colaboradores para la mudanza de CIDINCA. ECE se conserva y no se amplía en el MVP operativo; mantener desactivado y verificar aislamiento. Plano interactivo CW-M01-MJ01 aprobado como mejora futura, no bloqueante.
- No modificar código, migraciones, dependencias, Git, infraestructura o datos sin autorización específica. No iniciar servicios ni ejecutar scripts por leer este archivo.
- Usar solo datos ficticios y credenciales nuevas; no consultar Firebase, Gemini, GitHub ni bases históricas sin autorización. Nunca divulgar secretos. No reutilizar contenedor, volumen, puerto ocupado ni roles históricos.
- Revisar scripts de instalación, limpieza, seed y smoke antes de ejecutarlos. No ejecutar docker-compose.yml histórico tal cual. No usar reset, drop, down -v ni scripts destructivos sobre recursos existentes.
- Mantener loopback, evidencia de pruebas, manifiesto de cambios, hallazgos y limitaciones. Sin push ni despliegue hasta autorización explícita.

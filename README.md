# ClinicWise

## Estado de recuperación

Este árbol es un candidato local de baseline, no oficial y no autorizado para publicación. La historia Git conserva configuraciones y credenciales históricas; no reescribirla ni publicar referencias.

## Entorno local aislado

Seguir `docs/recovery/CW-R1_RECUPERACION_LOCAL.md`. La infraestructura aprobada usa `docker/compose.cw-recovery.yaml`; no utilizar Compose histórico. Mantener Next.js y PostgreSQL enlazados exclusivamente a loopback y `ENABLE_ECE=false`.

El archivo `.env.example` documenta nombres de variables. Crear la configuración privada fuera de Git con credenciales nuevas; no copiar valores históricos. No iniciar migraciones sin confirmar que `MIGRATE_DATABASE_URL` apunta a la base nueva autorizada.

## Comandos de paquete

Los comandos vigentes están en `package.json`. `npm run dev` inicia Next.js en `127.0.0.1:9002`; `npm run typecheck`, `npm run lint`, `npm run build` y `npm run prisma:generate` son validaciones/generación locales. `npm run prisma:migrate:deploy:admin` utiliza la URL de migración; requiere autorización y verificación explícita del destino.

## Módulo ECE

ECE se preserva como desarrollo recuperado, pero queda fuera de la primera fase operativa. Mantener `ENABLE_ECE=false`. Los scripts históricos de seeds/importación se retiraron del candidato; no ejecutarlos desde copias de archivo.

## Prioridades

- M01: gestión de espacios.
- M02: gestión de colaboradores.
- Agenda y reservas: integración operativa.
- CW-M01-MJ01: plano interactivo, mejora futura aprobada.
- CW-CFG-MJ03: identidad institucional configurable, requerimiento confirmado; las opciones técnicas siguen propuestas.
- CW-SEC-01: modernización tecnológica y seguridad de dependencias antes de M01/M02; prioridad P0 propuesta.

La documentación bajo `docs/recovery/historical-agents/` es solo referencia histórica, no instrucciones vigentes para Orca.

## Imágenes y licencia

Las imágenes del catálogo se leen desde `public/catalog/`. Licencia MIT; consultar `LICENSE`.
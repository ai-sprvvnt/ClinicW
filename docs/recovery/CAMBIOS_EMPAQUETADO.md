# Cambios de empaquetado

- `docker-compose.yml`: Credencial literal reemplazada por variable obligatoria; compose histórico NO ejecutar.
- `README.md`: Contraseñas de URI de ejemplo sustituidas por marcador.
- `SERVER_TESTING_SETUP.md`: Contraseñas de URI de ejemplo sustituidas por marcador.
- `.gitignore`: Permitir plantilla .env.example y excluir logs/PM2.
- Nuevos AGENTS.md, .env.example y documentos de recuperación.
- Configuración PM2 raíz y agentes históricos reubicados. .pm2.zip no se incorpora (logs y estado runtime).
- No se incorpora .git, Firebase histórico, SQLite ni temporales; respaldos originales locales son la referencia.
- No se modifican src/ ni migraciones.
- La búsqueda de patrones de secretos no garantiza ausencia total; revisar antes de publicar.

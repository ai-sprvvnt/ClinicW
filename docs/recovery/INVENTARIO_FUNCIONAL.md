# Inventario funcional (revisión estática, no aceptación)

- Operación: Room, Booking, Doctor; disponibilidad, reservas, ocupación y agenda. Revisar concurrencia, transiciones, coherencia temporal y autorización.
- Colaboradores: User, Doctor, Role, UserRole, Session; tipos Profesional, PracticasProfesionales, ServicioSocial y PersonalInterno; gestión de administradores y datos profesionales. Confirmar reglas de negocio y permisos.
- ECE: Establishment, Patient, MedicalRecord, ClinicalDocument, ClinicalHistory, EvolutionNote, InformedConsent, NursingSheet, DiagnosticAux, Interconsult, ReferralTransfer, AuditEvent y catálogos. 23 rutas API recuperadas, 5 migraciones ECE dentro de 9 PostgreSQL. Mantener desactivado en primera entrega operativa; verificar que no sea accesible.
- Configuración institucional: ClinicSettings, Establishment; catálogos geográficos y documentales. Genkit/Gemini opcional, no conectar durante recuperación.
- 28 modelos Prisma; Next.js/React/TypeScript; versiones bloqueadas Next 15.5.14, React 19.2.1, Prisma 5.22.0 (verificar lock antes de instalar); PostgreSQL 16. Puerto de aplicación declarado 9002.
- Evidencias: prisma/schema.prisma, prisma/migrations/, src/app/api/, docs/1_especificacion_tecnica.md, implementation_plan_detailed.md y TODO.md. La documentación histórica no demuestra funcionamiento.

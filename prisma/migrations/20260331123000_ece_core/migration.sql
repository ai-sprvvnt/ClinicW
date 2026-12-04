-- CreateEnum
CREATE TYPE "ClinicalDocumentStatus" AS ENUM (
  'BORRADOR',
  'FIRMADO',
  'ANULADO',
  'VERSIONADO'
);

-- CreateEnum
CREATE TYPE "ClinicalDocumentType" AS ENUM (
  'HISTORIA_CLINICA',
  'NOTA_EVOLUCION',
  'CONSENTIMIENTO_INFORMADO',
  'HOJA_ENFERMERIA',
  'AUX_DIAGNOSTICO',
  'INTERCONSULTA',
  'REFERENCIA_TRASLADO',
  'NOTA_URGENCIAS',
  'NOTA_INGRESO',
  'NOTA_EGRESO'
);

-- Catalog tables
CREATE TABLE "CatTipoEstablecimiento" (
  "clave" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  CONSTRAINT "CatTipoEstablecimiento_pkey" PRIMARY KEY ("clave")
);

CREATE TABLE "CatTipoDocumento" (
  "clave" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  CONSTRAINT "CatTipoDocumento_pkey" PRIMARY KEY ("clave")
);

CREATE TABLE "CatEstatusDocumento" (
  "clave" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  CONSTRAINT "CatEstatusDocumento_pkey" PRIMARY KEY ("clave")
);

CREATE TABLE "CatSexo" (
  "clave" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  CONSTRAINT "CatSexo_pkey" PRIMARY KEY ("clave")
);

CREATE TABLE "CatEntidadFederativa" (
  "clave" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  CONSTRAINT "CatEntidadFederativa_pkey" PRIMARY KEY ("clave")
);

CREATE TABLE "CatMunicipio" (
  "claveEntidad" TEXT NOT NULL,
  "claveMunicipio" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  CONSTRAINT "CatMunicipio_pkey" PRIMARY KEY ("claveEntidad", "claveMunicipio")
);

CREATE TABLE "CatLocalidad" (
  "claveEntidad" TEXT NOT NULL,
  "claveMunicipio" TEXT NOT NULL,
  "claveLocalidad" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  CONSTRAINT "CatLocalidad_pkey" PRIMARY KEY ("claveEntidad", "claveMunicipio", "claveLocalidad")
);

CREATE TABLE "CatNacionalidad" (
  "clave" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  CONSTRAINT "CatNacionalidad_pkey" PRIMARY KEY ("clave")
);

-- Roles
CREATE TABLE "Role" (
  "id" TEXT NOT NULL,
  "clave" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  "descripcion" TEXT,
  CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Role_clave_key" ON "Role"("clave");

CREATE TABLE "UserRole" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "roleId" TEXT NOT NULL,
  "establishmentId" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserRole_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "UserRole_userId_idx" ON "UserRole"("userId");
CREATE INDEX "UserRole_roleId_idx" ON "UserRole"("roleId");

-- Patients
CREATE TABLE "Patient" (
  "id" TEXT NOT NULL,
  "curp" TEXT NOT NULL,
  "primerApellido" TEXT NOT NULL,
  "segundoApellido" TEXT,
  "nombre" TEXT NOT NULL,
  "fechaNacimiento" DATE NOT NULL,
  "edonac" TEXT NOT NULL,
  "sexo" TEXT NOT NULL,
  "nacionalidad" TEXT NOT NULL,
  "folioInterno" TEXT NOT NULL,
  "edoResidencia" TEXT NOT NULL,
  "munResidencia" TEXT NOT NULL,
  "locResidencia" TEXT NOT NULL,
  "domicilio" TEXT,
  "telefono" TEXT,
  "correo" TEXT,
  "activo" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Patient_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Patient_curp_key" ON "Patient"("curp");

-- Medical records
CREATE TABLE "MedicalRecord" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "establishmentId" TEXT NOT NULL,
  "numeroExpediente" TEXT NOT NULL,
  "fechaApertura" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fechaUltimoActoMedico" TIMESTAMPTZ(3),
  "estado" TEXT NOT NULL DEFAULT 'ACTIVO',
  "observaciones" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "MedicalRecord_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MedicalRecord_patientId_establishmentId_idx" ON "MedicalRecord"("patientId", "establishmentId");
CREATE INDEX "MedicalRecord_estado_idx" ON "MedicalRecord"("estado");

-- Clinical documents
CREATE TABLE "ClinicalDocument" (
  "id" TEXT NOT NULL,
  "medicalRecordId" TEXT NOT NULL,
  "tipoDocumento" "ClinicalDocumentType" NOT NULL,
  "fechaHoraCreacion" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "fechaHoraCierre" TIMESTAMPTZ(3),
  "elaboradoPorUsuarioId" TEXT NOT NULL,
  "firmadoPorUsuarioId" TEXT,
  "nombreResponsable" TEXT NOT NULL,
  "cedulaResponsable" TEXT,
  "nombrePacienteSnapshot" TEXT NOT NULL,
  "edadSnapshot" INTEGER NOT NULL,
  "sexoSnapshot" TEXT NOT NULL,
  "numeroExpedienteSnapshot" TEXT NOT NULL,
  "numeroCama" TEXT,
  "estatusDocumento" "ClinicalDocumentStatus" NOT NULL DEFAULT 'BORRADOR',
  "bloqueadoEdicion" BOOLEAN NOT NULL DEFAULT false,
  "version" INTEGER NOT NULL DEFAULT 1,
  "documentoPadreId" TEXT,
  "hashIntegridad" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "ClinicalDocument_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ClinicalDocument_medicalRecordId_tipoDocumento_idx" ON "ClinicalDocument"("medicalRecordId", "tipoDocumento");
CREATE INDEX "ClinicalDocument_documentoPadreId_idx" ON "ClinicalDocument"("documentoPadreId");

-- Document details
CREATE TABLE "ClinicalHistory" (
  "documentId" TEXT NOT NULL,
  "fichaIdentificacionJson" JSONB NOT NULL,
  "grupoEtnico" TEXT,
  "antecedentesHeredoFamiliares" TEXT NOT NULL,
  "antecedentesPersonalesPatologicos" TEXT NOT NULL,
  "antecedentesPersonalesNoPatologicos" TEXT NOT NULL,
  "padecimientoActual" TEXT NOT NULL,
  "interrogatorioAparatosSistemas" TEXT NOT NULL,
  "habitusExterior" TEXT,
  "temperatura" NUMERIC(4,1),
  "tensionArterial" TEXT,
  "frecuenciaCardiaca" INTEGER,
  "frecuenciaRespiratoria" INTEGER,
  "peso" NUMERIC(5,2),
  "talla" NUMERIC(4,2),
  "exploracionCabeza" TEXT,
  "exploracionCuello" TEXT,
  "exploracionTorax" TEXT,
  "exploracionAbdomen" TEXT,
  "exploracionMiembros" TEXT,
  "exploracionGenitales" TEXT,
  "resultadosPreviosActuales" TEXT,
  "diagnosticos" TEXT NOT NULL,
  "pronostico" TEXT NOT NULL,
  "indicacionTerapeutica" TEXT NOT NULL,
  CONSTRAINT "ClinicalHistory_pkey" PRIMARY KEY ("documentId")
);

CREATE TABLE "EvolutionNote" (
  "documentId" TEXT NOT NULL,
  "evolucionCuadroClinico" TEXT NOT NULL,
  "signosVitalesJson" JSONB,
  "resultadosRelevantes" TEXT,
  "diagnosticos" TEXT NOT NULL,
  "pronostico" TEXT NOT NULL,
  "tratamientoIndicaciones" TEXT NOT NULL,
  CONSTRAINT "EvolutionNote_pkey" PRIMARY KEY ("documentId")
);

CREATE TABLE "InformedConsent" (
  "documentId" TEXT NOT NULL,
  "nombreInstitucion" TEXT,
  "nombreEstablecimiento" TEXT NOT NULL,
  "tituloDocumento" TEXT NOT NULL,
  "lugarEmision" TEXT NOT NULL,
  "fechaEmision" TIMESTAMPTZ(3) NOT NULL,
  "actoAutorizado" TEXT NOT NULL,
  "riesgosBeneficios" TEXT NOT NULL,
  "autorizacionContingencias" TEXT NOT NULL,
  "otorganteNombre" TEXT NOT NULL,
  "otorganteTipo" TEXT NOT NULL,
  "otorganteFirmaRef" TEXT,
  "medicoNombre" TEXT NOT NULL,
  "medicoFirmaRef" TEXT,
  "testigo1Nombre" TEXT,
  "testigo1FirmaRef" TEXT,
  "testigo2Nombre" TEXT,
  "testigo2FirmaRef" TEXT,
  CONSTRAINT "InformedConsent_pkey" PRIMARY KEY ("documentId")
);

CREATE TABLE "NursingSheet" (
  "documentId" TEXT NOT NULL,
  "habitusExterior" TEXT,
  "graficaSignosVitalesJson" JSONB,
  "ministracionMedicamentosJson" JSONB,
  "procedimientosRealizados" TEXT,
  "valoracionDolor" TEXT,
  "nivelRiesgoCaidas" TEXT,
  "observaciones" TEXT,
  CONSTRAINT "NursingSheet_pkey" PRIMARY KEY ("documentId")
);

CREATE TABLE "DiagnosticAux" (
  "documentId" TEXT NOT NULL,
  "fechaHoraEstudio" TIMESTAMPTZ(3) NOT NULL,
  "identificacionSolicitante" TEXT NOT NULL,
  "estudioSolicitado" TEXT NOT NULL,
  "problemaClinicoEstudio" TEXT NOT NULL,
  "resultadosEstudio" TEXT NOT NULL,
  "incidentesAccidentes" TEXT,
  "identificacionRealizador" TEXT NOT NULL,
  "nombreInformante" TEXT NOT NULL,
  CONSTRAINT "DiagnosticAux_pkey" PRIMARY KEY ("documentId")
);

-- Audit
CREATE TABLE "AuditEvent" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "patientId" TEXT,
  "medicalRecordId" TEXT,
  "documentId" TEXT,
  "accion" TEXT NOT NULL,
  "detalle" JSONB,
  "ipOrigen" TEXT,
  "userAgent" TEXT,
  "fechaHora" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AuditEvent_userId_idx" ON "AuditEvent"("userId");
CREATE INDEX "AuditEvent_patientId_idx" ON "AuditEvent"("patientId");
CREATE INDEX "AuditEvent_medicalRecordId_idx" ON "AuditEvent"("medicalRecordId");
CREATE INDEX "AuditEvent_documentId_idx" ON "AuditEvent"("documentId");

-- Foreign keys
ALTER TABLE "Establishment"
  ADD CONSTRAINT "Establishment_tipoEstablecimientoId_fkey"
  FOREIGN KEY ("tipoEstablecimientoId") REFERENCES "CatTipoEstablecimiento"("clave") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "CatMunicipio"
  ADD CONSTRAINT "CatMunicipio_claveEntidad_fkey"
  FOREIGN KEY ("claveEntidad") REFERENCES "CatEntidadFederativa"("clave") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "CatLocalidad"
  ADD CONSTRAINT "CatLocalidad_claveEntidad_claveMunicipio_fkey"
  FOREIGN KEY ("claveEntidad", "claveMunicipio") REFERENCES "CatMunicipio"("claveEntidad", "claveMunicipio") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Patient"
  ADD CONSTRAINT "Patient_sexo_fkey" FOREIGN KEY ("sexo") REFERENCES "CatSexo"("clave") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Patient"
  ADD CONSTRAINT "Patient_edonac_fkey" FOREIGN KEY ("edonac") REFERENCES "CatEntidadFederativa"("clave") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Patient"
  ADD CONSTRAINT "Patient_edoResidencia_fkey" FOREIGN KEY ("edoResidencia") REFERENCES "CatEntidadFederativa"("clave") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Patient"
  ADD CONSTRAINT "Patient_edoResidencia_munResidencia_fkey"
  FOREIGN KEY ("edoResidencia", "munResidencia") REFERENCES "CatMunicipio"("claveEntidad", "claveMunicipio") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Patient"
  ADD CONSTRAINT "Patient_edoResidencia_munResidencia_locResidencia_fkey"
  FOREIGN KEY ("edoResidencia", "munResidencia", "locResidencia") REFERENCES "CatLocalidad"("claveEntidad", "claveMunicipio", "claveLocalidad") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Patient"
  ADD CONSTRAINT "Patient_nacionalidad_fkey" FOREIGN KEY ("nacionalidad") REFERENCES "CatNacionalidad"("clave") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "UserRole"
  ADD CONSTRAINT "UserRole_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "UserRole"
  ADD CONSTRAINT "UserRole_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "UserRole"
  ADD CONSTRAINT "UserRole_establishmentId_fkey" FOREIGN KEY ("establishmentId") REFERENCES "Establishment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "MedicalRecord"
  ADD CONSTRAINT "MedicalRecord_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MedicalRecord"
  ADD CONSTRAINT "MedicalRecord_establishmentId_fkey" FOREIGN KEY ("establishmentId") REFERENCES "Establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ClinicalDocument"
  ADD CONSTRAINT "ClinicalDocument_medicalRecordId_fkey" FOREIGN KEY ("medicalRecordId") REFERENCES "MedicalRecord"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClinicalDocument"
  ADD CONSTRAINT "ClinicalDocument_elaboradoPorUsuarioId_fkey" FOREIGN KEY ("elaboradoPorUsuarioId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClinicalDocument"
  ADD CONSTRAINT "ClinicalDocument_firmadoPorUsuarioId_fkey" FOREIGN KEY ("firmadoPorUsuarioId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ClinicalDocument"
  ADD CONSTRAINT "ClinicalDocument_documentoPadreId_fkey" FOREIGN KEY ("documentoPadreId") REFERENCES "ClinicalDocument"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ClinicalHistory"
  ADD CONSTRAINT "ClinicalHistory_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ClinicalDocument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EvolutionNote"
  ADD CONSTRAINT "EvolutionNote_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ClinicalDocument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InformedConsent"
  ADD CONSTRAINT "InformedConsent_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ClinicalDocument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "NursingSheet"
  ADD CONSTRAINT "NursingSheet_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ClinicalDocument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DiagnosticAux"
  ADD CONSTRAINT "DiagnosticAux_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ClinicalDocument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "AuditEvent"
  ADD CONSTRAINT "AuditEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AuditEvent"
  ADD CONSTRAINT "AuditEvent_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AuditEvent"
  ADD CONSTRAINT "AuditEvent_medicalRecordId_fkey" FOREIGN KEY ("medicalRecordId") REFERENCES "MedicalRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AuditEvent"
  ADD CONSTRAINT "AuditEvent_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ClinicalDocument"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "Interconsult" (
  "documentId" TEXT NOT NULL,
  "criterioDiagnostico" TEXT NOT NULL,
  "planEstudios" TEXT,
  "sugerenciasDiagnosticas" TEXT,
  "tratamientoSugerido" TEXT,
  "motivoConsulta" TEXT NOT NULL,
  CONSTRAINT "Interconsult_pkey" PRIMARY KEY ("documentId")
);

CREATE TABLE "ReferralTransfer" (
  "documentId" TEXT NOT NULL,
  "establecimientoEnvia" TEXT NOT NULL,
  "establecimientoReceptor" TEXT NOT NULL,
  "motivoEnvio" TEXT NOT NULL,
  "impresionDiagnostica" TEXT NOT NULL,
  "terapeuticaEmpleada" TEXT,
  CONSTRAINT "ReferralTransfer_pkey" PRIMARY KEY ("documentId")
);

ALTER TABLE "Interconsult"
  ADD CONSTRAINT "Interconsult_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ClinicalDocument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ReferralTransfer"
  ADD CONSTRAINT "ReferralTransfer_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ClinicalDocument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

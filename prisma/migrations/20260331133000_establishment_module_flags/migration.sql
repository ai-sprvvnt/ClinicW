ALTER TABLE "Establishment"
  ADD COLUMN "modHistoriaClinica" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "modNotaEvolucion" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "modConsentimiento" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "modHojaEnfermeria" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "modAuxDiagnostico" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "modInterconsulta" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "modReferenciaTraslado" BOOLEAN NOT NULL DEFAULT false;

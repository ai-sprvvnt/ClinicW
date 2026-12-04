ALTER TABLE "Establishment"
  ADD COLUMN "estadoClave" TEXT,
  ADD COLUMN "municipioClave" TEXT,
  ADD COLUMN "localidadClave" TEXT;

ALTER TABLE "Establishment"
  ADD CONSTRAINT "Establishment_estadoClave_fkey"
  FOREIGN KEY ("estadoClave") REFERENCES "CatEntidadFederativa"("clave") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Establishment"
  ADD CONSTRAINT "Establishment_estadoClave_municipioClave_fkey"
  FOREIGN KEY ("estadoClave", "municipioClave") REFERENCES "CatMunicipio"("claveEntidad", "claveMunicipio") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Establishment"
  ADD CONSTRAINT "Establishment_estadoClave_municipioClave_localidadClave_fkey"
  FOREIGN KEY ("estadoClave", "municipioClave", "localidadClave") REFERENCES "CatLocalidad"("claveEntidad", "claveMunicipio", "claveLocalidad") ON DELETE SET NULL ON UPDATE CASCADE;

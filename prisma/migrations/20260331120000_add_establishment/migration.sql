-- CreateTable
CREATE TABLE "Establishment" (
    "id" TEXT NOT NULL,
    "clues" TEXT,
    "tipoEstablecimientoId" TEXT,
    "nombreEstablecimiento" TEXT NOT NULL,
    "institucion" TEXT,
    "razonSocial" TEXT,
    "domicilio" TEXT,
    "telefono" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Establishment_pkey" PRIMARY KEY ("id")
);

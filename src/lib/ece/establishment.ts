import { prisma } from '@/lib/db';

export type EstablishmentRow = {
  id: string;
  clues: string | null;
  tipoEstablecimientoId: string | null;
  nombreEstablecimiento: string;
  institucion: string | null;
  razonSocial: string | null;
  domicilio: string | null;
  telefono: string | null;
  estadoClave: string | null;
  municipioClave: string | null;
  localidadClave: string | null;
  modHistoriaClinica: boolean;
  modNotaEvolucion: boolean;
  modConsentimiento: boolean;
  modHojaEnfermeria: boolean;
  modAuxDiagnostico: boolean;
  modInterconsulta: boolean;
  modReferenciaTraslado: boolean;
  activo: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export async function getEstablishment(): Promise<EstablishmentRow | null> {
  const rows = await prisma.$queryRaw<EstablishmentRow[]>`
    SELECT
      "id",
      "clues",
      "tipoEstablecimientoId",
      "nombreEstablecimiento",
      "institucion",
      "razonSocial",
      "domicilio",
      "telefono",
      "estadoClave",
      "municipioClave",
      "localidadClave",
      "modHistoriaClinica",
      "modNotaEvolucion",
      "modConsentimiento",
      "modHojaEnfermeria",
      "modAuxDiagnostico",
      "modInterconsulta",
      "modReferenciaTraslado",
      "activo",
      "createdAt",
      "updatedAt"
    FROM "Establishment"
    ORDER BY "createdAt" ASC
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function hasEstablishment(): Promise<boolean> {
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    SELECT COUNT(*)::int AS count FROM "Establishment"
  `;
  return (rows[0]?.count ?? 0) > 0;
}

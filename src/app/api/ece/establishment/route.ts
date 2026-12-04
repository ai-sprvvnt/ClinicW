import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { prisma } from '@/lib/db';
import { requireAdmin, requireSuperAdmin } from '@/lib/api-auth';

type EstablishmentRow = {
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
};

async function getFirstEstablishment(): Promise<EstablishmentRow | null> {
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
      "activo"
    FROM "Establishment"
    ORDER BY "createdAt" ASC
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;

  const establishment = await getFirstEstablishment();
  return NextResponse.json({ establishment });
}

export async function POST(req: Request) {
  const { response } = await requireSuperAdmin();
  if (response) return response;

  const body = await req.json();
  const nombreEstablecimiento = String(body.nombreEstablecimiento || '').trim();
  if (!nombreEstablecimiento) {
    return NextResponse.json({ message: 'El nombre del establecimiento es obligatorio.' }, { status: 400 });
  }

  const payload = {
    clues: body.clues ? String(body.clues).trim() : null,
    tipoEstablecimientoId: body.tipoEstablecimientoId ? String(body.tipoEstablecimientoId).trim() : null,
    nombreEstablecimiento,
    institucion: body.institucion ? String(body.institucion).trim() : null,
    razonSocial: body.razonSocial ? String(body.razonSocial).trim() : null,
    domicilio: body.domicilio ? String(body.domicilio).trim() : null,
    telefono: body.telefono ? String(body.telefono).trim() : null,
    estadoClave: body.estadoClave ? String(body.estadoClave).trim() : null,
    municipioClave: body.municipioClave ? String(body.municipioClave).trim() : null,
    localidadClave: body.localidadClave ? String(body.localidadClave).trim() : null,
    modHistoriaClinica: body.modHistoriaClinica !== false,
    modNotaEvolucion: body.modNotaEvolucion !== false,
    modConsentimiento: body.modConsentimiento !== false,
    modHojaEnfermeria: body.modHojaEnfermeria !== false,
    modAuxDiagnostico: body.modAuxDiagnostico !== false,
    modInterconsulta: body.modInterconsulta === true,
    modReferenciaTraslado: body.modReferenciaTraslado === true,
    activo: body.activo === false ? false : true,
  };

  if (payload.telefono && !/^\d{10}$/.test(payload.telefono)) {
    return NextResponse.json({ message: 'Teléfono debe tener 10 dígitos numéricos.' }, { status: 400 });
  }

  if (payload.estadoClave) {
    const ent = await prisma.catEntidadFederativa.findUnique({ where: { clave: payload.estadoClave } });
    if (!ent) {
      return NextResponse.json({ message: 'Estado no existe en catálogo.' }, { status: 400 });
    }
  }
  if (payload.estadoClave && payload.municipioClave) {
    const mun = await prisma.catMunicipio.findUnique({
      where: {
        claveEntidad_claveMunicipio: {
          claveEntidad: payload.estadoClave,
          claveMunicipio: payload.municipioClave,
        },
      },
    });
    if (!mun) {
      return NextResponse.json({ message: 'Municipio no existe en catálogo.' }, { status: 400 });
    }
  }
  if (payload.estadoClave && payload.municipioClave && payload.localidadClave) {
    const loc = await prisma.catLocalidad.findUnique({
      where: {
        claveEntidad_claveMunicipio_claveLocalidad: {
          claveEntidad: payload.estadoClave,
          claveMunicipio: payload.municipioClave,
          claveLocalidad: payload.localidadClave,
        },
      },
    });
    if (!loc) {
      return NextResponse.json({ message: 'Localidad no existe en catálogo.' }, { status: 400 });
    }
  }

  const existing = await getFirstEstablishment();
  if (existing) {
    await prisma.$executeRaw`
      UPDATE "Establishment"
      SET
        "clues" = ${payload.clues},
        "tipoEstablecimientoId" = ${payload.tipoEstablecimientoId},
        "nombreEstablecimiento" = ${payload.nombreEstablecimiento},
        "institucion" = ${payload.institucion},
        "razonSocial" = ${payload.razonSocial},
        "domicilio" = ${payload.domicilio},
        "telefono" = ${payload.telefono},
        "estadoClave" = ${payload.estadoClave},
        "municipioClave" = ${payload.municipioClave},
        "localidadClave" = ${payload.localidadClave},
        "modHistoriaClinica" = ${payload.modHistoriaClinica},
        "modNotaEvolucion" = ${payload.modNotaEvolucion},
        "modConsentimiento" = ${payload.modConsentimiento},
        "modHojaEnfermeria" = ${payload.modHojaEnfermeria},
        "modAuxDiagnostico" = ${payload.modAuxDiagnostico},
        "modInterconsulta" = ${payload.modInterconsulta},
        "modReferenciaTraslado" = ${payload.modReferenciaTraslado},
        "activo" = ${payload.activo},
        "updatedAt" = NOW()
      WHERE "id" = ${existing.id}
    `;
  } else {
    const id = randomUUID();
    await prisma.$executeRaw`
      INSERT INTO "Establishment"
        ("id", "clues", "tipoEstablecimientoId", "nombreEstablecimiento", "institucion", "razonSocial", "domicilio", "telefono", "estadoClave", "municipioClave", "localidadClave", "modHistoriaClinica", "modNotaEvolucion", "modConsentimiento", "modHojaEnfermeria", "modAuxDiagnostico", "modInterconsulta", "modReferenciaTraslado", "activo", "createdAt", "updatedAt")
      VALUES
        (${id}, ${payload.clues}, ${payload.tipoEstablecimientoId}, ${payload.nombreEstablecimiento}, ${payload.institucion}, ${payload.razonSocial}, ${payload.domicilio}, ${payload.telefono}, ${payload.estadoClave}, ${payload.municipioClave}, ${payload.localidadClave}, ${payload.modHistoriaClinica}, ${payload.modNotaEvolucion}, ${payload.modConsentimiento}, ${payload.modHojaEnfermeria}, ${payload.modAuxDiagnostico}, ${payload.modInterconsulta}, ${payload.modReferenciaTraslado}, ${payload.activo}, NOW(), NOW())
    `;
  }

  const establishment = await getFirstEstablishment();
  return NextResponse.json({ establishment });
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady } from '@/lib/ece/guard';
import { logAuditEvent } from '@/lib/ece/audit';

function normalizeString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response, user } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const { id } = await params;
  const patient = await prisma.patient.findUnique({ where: { id } });
  if (!patient) {
    return NextResponse.json({ message: 'Paciente no encontrado.' }, { status: 404 });
  }

  await logAuditEvent({
    userId: user.id,
    patientId: patient.id,
    accion: 'CONSULTAR_PACIENTE',
  });

  return NextResponse.json({ patient });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response, user } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const { id } = await params;
  const body = await req.json();
  const updates: Record<string, any> = {};
  const allowed = [
    'primerApellido',
    'segundoApellido',
    'nombre',
    'fechaNacimiento',
    'edonac',
    'sexo',
    'nacionalidad',
    'folioInterno',
    'edoResidencia',
    'munResidencia',
    'locResidencia',
    'domicilio',
    'telefono',
    'correo',
    'activo',
  ];

  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, key)) {
      if (key === 'fechaNacimiento') {
        updates[key] = new Date(body[key]);
      } else if (key === 'activo') {
        updates[key] = Boolean(body[key]);
      } else {
        updates[key] = normalizeString(body[key]) || null;
      }
    }
  }

  try {
    if (updates.sexo) {
      const sexo = await prisma.catSexo.findUnique({ where: { clave: updates.sexo } });
      if (!sexo) {
        return NextResponse.json({ message: 'Sexo no existe en catálogo.' }, { status: 400 });
      }
    }
    if (updates.nacionalidad) {
      const nac = await prisma.catNacionalidad.findUnique({ where: { clave: updates.nacionalidad } });
      if (!nac) {
        return NextResponse.json({ message: 'Nacionalidad no existe en catálogo.' }, { status: 400 });
      }
    }
    if (updates.edonac) {
      const ent = await prisma.catEntidadFederativa.findUnique({ where: { clave: updates.edonac } });
      if (!ent) {
        return NextResponse.json({ message: 'Entidad de nacimiento no existe en catálogo.' }, { status: 400 });
      }
    }
    if (updates.edoResidencia) {
      const ent = await prisma.catEntidadFederativa.findUnique({ where: { clave: updates.edoResidencia } });
      if (!ent) {
        return NextResponse.json({ message: 'Entidad de residencia no existe en catálogo.' }, { status: 400 });
      }
    }
    if (updates.edoResidencia && updates.munResidencia) {
      const mun = await prisma.catMunicipio.findUnique({
        where: {
          claveEntidad_claveMunicipio: {
            claveEntidad: updates.edoResidencia,
            claveMunicipio: updates.munResidencia,
          },
        },
      });
      if (!mun) {
        return NextResponse.json({ message: 'Municipio de residencia no existe en catálogo.' }, { status: 400 });
      }
    }
    if (updates.edoResidencia && updates.munResidencia && updates.locResidencia) {
      const loc = await prisma.catLocalidad.findUnique({
        where: {
          claveEntidad_claveMunicipio_claveLocalidad: {
            claveEntidad: updates.edoResidencia,
            claveMunicipio: updates.munResidencia,
            claveLocalidad: updates.locResidencia,
          },
        },
      });
      if (!loc) {
        return NextResponse.json({ message: 'Localidad de residencia no existe en catálogo.' }, { status: 400 });
      }
    }

    const patient = await prisma.patient.update({
      where: { id },
      data: updates,
    });

    await logAuditEvent({
      userId: user.id,
      patientId: patient.id,
      accion: 'ACTUALIZAR_PACIENTE',
      detalle: { fields: Object.keys(updates) },
    });

    return NextResponse.json({ patient });
  } catch (error: any) {
    return NextResponse.json({ message: 'No se pudo actualizar el paciente.' }, { status: 400 });
  }
}

import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady } from '@/lib/ece/guard';
import { logAuditEvent } from '@/lib/ece/audit';

function normalizeString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function validatePatientPayload(body: any) {
  const errors: string[] = [];
  const curp = normalizeString(body.curp).toUpperCase();
  const curpRegex =
    /^[A-Z][AEIOUX][A-Z]{2}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[HM](AS|BC|BS|CC|CL|CM|CS|CH|DF|DG|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QT|QR|SP|SL|SR|TC|TS|TL|VZ|YN|ZS|NE)[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d$/;
  if (curp.length !== 18) errors.push('CURP debe tener 18 caracteres.');
  else if (!curpRegex.test(curp)) errors.push('CURP con formato inválido.');
  const primerApellido = normalizeString(body.primerApellido);
  const nombre = normalizeString(body.nombre);
  const fechaNacimiento = normalizeString(body.fechaNacimiento);
  const edonac = normalizeString(body.edonac);
  const sexo = normalizeString(body.sexo);
  const nacionalidad = normalizeString(body.nacionalidad);
  const folioInterno = normalizeString(body.folioInterno);
  const edoResidencia = normalizeString(body.edoResidencia);
  const munResidencia = normalizeString(body.munResidencia);
  const locResidencia = normalizeString(body.locResidencia);
  const telefono = normalizeString(body.telefono);
  const correo = normalizeString(body.correo);

  if (!primerApellido) errors.push('Primer apellido es obligatorio.');
  if (!nombre) errors.push('Nombre es obligatorio.');
  if (!fechaNacimiento) errors.push('Fecha de nacimiento es obligatoria.');
  if (edonac.length !== 2) errors.push('Entidad de nacimiento debe ser clave de 2 dígitos.');
  if (sexo.length !== 1) errors.push('Sexo debe ser clave de 1 carácter.');
  if (nacionalidad.length < 3) errors.push('Nacionalidad debe ser clave válida.');
  // folioInterno se autogenera si no se envía
  if (edoResidencia.length !== 2) errors.push('Entidad de residencia debe ser clave de 2 dígitos.');
  if (munResidencia.length !== 3) errors.push('Municipio de residencia debe ser clave de 3 dígitos.');
  if (locResidencia.length !== 4) errors.push('Localidad de residencia debe ser clave de 4 dígitos.');
  if (telefono && !/^\d{10}$/.test(telefono)) errors.push('Teléfono debe tener 10 dígitos.');
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) errors.push('Correo inválido.');

  return {
    ok: errors.length === 0,
    errors,
    data: {
      curp,
      primerApellido,
      segundoApellido: normalizeString(body.segundoApellido) || null,
      nombre,
      fechaNacimiento,
      edonac,
      sexo,
      nacionalidad,
      folioInterno,
      edoResidencia,
      munResidencia,
      locResidencia,
      domicilio: normalizeString(body.domicilio) || null,
      telefono: telefono || null,
      correo: correo || null,
    },
  };
}

async function generateNextFolioInterno() {
  const now = new Date();
  const year = now.getFullYear();
  const yearTwo = String(year % 100).padStart(2, '0');
  const prefix = `EXP-${yearTwo}-`;
  const lockKey = year;

  return await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;
    const latest = await tx.patient.findFirst({
      where: { folioInterno: { startsWith: prefix } },
      orderBy: { folioInterno: 'desc' },
      select: { folioInterno: true },
    });
    const currentMax = latest?.folioInterno
      ? Number(latest.folioInterno.slice(prefix.length))
      : 0;
    const next = currentMax + 1;
    if (next > 99999) {
      throw new Error('Límite de folios alcanzado para el año.');
    }
    return `${prefix}${String(next).padStart(5, '0')}`;
  });
}

export async function GET(req: Request) {
  const { response, user } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const { searchParams } = new URL(req.url);
  const curp = searchParams.get('curp')?.trim().toUpperCase();
  const q = searchParams.get('q')?.trim();
  const sexo = searchParams.get('sexo')?.trim();
  const edoResidencia = searchParams.get('edoResidencia')?.trim();
  const munResidencia = searchParams.get('munResidencia')?.trim();
  const locResidencia = searchParams.get('locResidencia')?.trim();
  const activoParam = searchParams.get('activo')?.trim();
  const createdFrom = searchParams.get('createdFrom')?.trim();
  const createdTo = searchParams.get('createdTo')?.trim();
  const nacimientoFrom = searchParams.get('nacimientoFrom')?.trim();
  const nacimientoTo = searchParams.get('nacimientoTo')?.trim();
  const limitParam = Number(searchParams.get('limit') || '100');
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 200) : 100;

  const filters: any[] = [];
  if (curp) {
    filters.push({ curp });
  } else if (q) {
    filters.push({
      OR: [
        { curp: { contains: q, mode: 'insensitive' } },
        { folioInterno: { contains: q, mode: 'insensitive' } },
        { nombre: { contains: q, mode: 'insensitive' } },
        { primerApellido: { contains: q, mode: 'insensitive' } },
        { segundoApellido: { contains: q, mode: 'insensitive' } },
        { correo: { contains: q, mode: 'insensitive' } },
      ],
    });
  }

  if (sexo) filters.push({ sexo });
  if (edoResidencia) filters.push({ edoResidencia });
  if (munResidencia) filters.push({ munResidencia });
  if (locResidencia) filters.push({ locResidencia });
  if (activoParam === 'true') filters.push({ activo: true });
  if (activoParam === 'false') filters.push({ activo: false });

  if (createdFrom || createdTo) {
    const createdAt: Record<string, Date> = {};
    if (createdFrom) createdAt.gte = new Date(createdFrom);
    if (createdTo) createdAt.lte = new Date(createdTo);
    filters.push({ createdAt });
  }
  if (nacimientoFrom || nacimientoTo) {
    const fechaNacimiento: Record<string, Date> = {};
    if (nacimientoFrom) fechaNacimiento.gte = new Date(nacimientoFrom);
    if (nacimientoTo) fechaNacimiento.lte = new Date(nacimientoTo);
    filters.push({ fechaNacimiento });
  }

  const where = filters.length > 0 ? { AND: filters } : undefined;

  const patients = await prisma.patient.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: {
      id: true,
      curp: true,
      primerApellido: true,
      segundoApellido: true,
      nombre: true,
      folioInterno: true,
      correo: true,
      createdAt: true,
    },
  });

  await logAuditEvent({
    userId: user.id,
    accion: 'CONSULTAR_PACIENTES',
    detalle: curp
      ? { curp }
      : q
        ? { q }
        : sexo || edoResidencia || munResidencia || locResidencia || activoParam || createdFrom || createdTo || nacimientoFrom || nacimientoTo
          ? {
              sexo,
              edoResidencia,
              munResidencia,
              locResidencia,
              activo: activoParam,
              createdFrom,
              createdTo,
              nacimientoFrom,
              nacimientoTo,
            }
          : null,
  });

  return NextResponse.json({ patients, limit });
}

export async function POST(req: Request) {
  const { response, user } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const body = await req.json();
  const validation = validatePatientPayload(body);
  if (!validation.ok) {
    return NextResponse.json({ message: 'Validación fallida.', errors: validation.errors }, { status: 400 });
  }

  try {
    const [sexo, nacionalidad, entidadNac, entidadRes, municipioRes, localidadRes] = await Promise.all([
      prisma.catSexo.findUnique({ where: { clave: validation.data.sexo } }),
      prisma.catNacionalidad.findUnique({ where: { clave: validation.data.nacionalidad } }),
      prisma.catEntidadFederativa.findUnique({ where: { clave: validation.data.edonac } }),
      prisma.catEntidadFederativa.findUnique({ where: { clave: validation.data.edoResidencia } }),
      prisma.catMunicipio.findUnique({
        where: {
          claveEntidad_claveMunicipio: {
            claveEntidad: validation.data.edoResidencia,
            claveMunicipio: validation.data.munResidencia,
          },
        },
      }),
      prisma.catLocalidad.findUnique({
        where: {
          claveEntidad_claveMunicipio_claveLocalidad: {
            claveEntidad: validation.data.edoResidencia,
            claveMunicipio: validation.data.munResidencia,
            claveLocalidad: validation.data.locResidencia,
          },
        },
      }),
    ]);

    const missing: string[] = [];
    if (!sexo) missing.push('Sexo no existe en catálogo.');
    if (!nacionalidad) missing.push('Nacionalidad no existe en catálogo.');
    if (!entidadNac) missing.push('Entidad de nacimiento no existe en catálogo.');
    if (!entidadRes) missing.push('Entidad de residencia no existe en catálogo.');
    if (!municipioRes) missing.push('Municipio de residencia no existe en catálogo.');
    if (!localidadRes) missing.push('Localidad de residencia no existe en catálogo.');

    if (missing.length > 0) {
      return NextResponse.json({ message: 'Catálogos inválidos.', errors: missing }, { status: 400 });
    }

    const folioInternoFinal =
      validation.data.folioInterno && validation.data.folioInterno.trim().length > 0
        ? validation.data.folioInterno
        : await generateNextFolioInterno();

    const patient = await prisma.patient.create({
      data: {
        ...validation.data,
        folioInterno: folioInternoFinal,
        fechaNacimiento: new Date(validation.data.fechaNacimiento),
      },
    });

    await logAuditEvent({
      userId: user.id,
      patientId: patient.id,
      accion: 'CREAR_PACIENTE',
    });

    return NextResponse.json({ patient });
  } catch (error: any) {
    console.error('Error creando paciente', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        const target = Array.isArray(error.meta?.target) ? error.meta?.target.join(', ') : String(error.meta?.target || '');
        if (target.includes('curp')) {
          return NextResponse.json({ message: 'Ya existe un paciente con esa CURP.' }, { status: 400 });
        }
        if (target.includes('folioInterno')) {
          return NextResponse.json({ message: 'Folio interno duplicado. Intenta nuevamente.' }, { status: 400 });
        }
        return NextResponse.json({ message: 'Registro duplicado. Verifica los datos.' }, { status: 400 });
      }
    }
    const detail = process.env.NODE_ENV === 'development' ? String(error?.message || error) : undefined;
    return NextResponse.json({ message: 'No se pudo crear el paciente.', detail }, { status: 400 });
  }
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/api-auth';

const DEFAULT_TIPOS = [
  { clave: 'CONSULTORIO', nombre: 'Consultorio' },
  { clave: 'CLINICA', nombre: 'Clínica' },
  { clave: 'HOSPITAL', nombre: 'Hospital' },
  { clave: 'UNIDAD_MEDICA', nombre: 'Unidad médica' },
  { clave: 'LABORATORIO', nombre: 'Laboratorio' },
  { clave: 'OTRO', nombre: 'Otro' },
];

export async function GET(req: Request) {
  const { response } = await requireAdmin();
  if (response) return response;

  const url = new URL(req.url);
  const forceSeed = url.searchParams.get('seed') === '1';
  const existing = await prisma.catTipoEstablecimiento.findMany({ take: 1 });

  if (forceSeed || existing.length === 0) {
    await prisma.catTipoEstablecimiento.createMany({
      data: DEFAULT_TIPOS,
      skipDuplicates: true,
    });
  }

  const tipos = await prisma.catTipoEstablecimiento.findMany({
    orderBy: { nombre: 'asc' },
  });

  return NextResponse.json({ tipos });
}

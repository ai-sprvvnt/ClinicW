import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady } from '@/lib/ece/guard';

export async function GET() {
  const { response } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const [sexos, nacionalidades, entidades] = await Promise.all([
    prisma.catSexo.findMany({ orderBy: { clave: 'asc' } }),
    prisma.catNacionalidad.findMany({ orderBy: { clave: 'asc' } }),
    prisma.catEntidadFederativa.findMany({ orderBy: { clave: 'asc' } }),
  ]);

  return NextResponse.json({ sexos, nacionalidades, entidades });
}

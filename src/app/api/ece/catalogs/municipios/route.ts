import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady } from '@/lib/ece/guard';

export async function GET(req: Request) {
  const { response } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const { searchParams } = new URL(req.url);
  const cveEnt = searchParams.get('cve_ent')?.trim();
  if (!cveEnt || cveEnt.length !== 2) {
    return NextResponse.json({ message: 'cve_ent es requerido (2 dígitos).' }, { status: 400 });
  }

  const municipios = await prisma.catMunicipio.findMany({
    where: { claveEntidad: cveEnt },
    orderBy: { nombre: 'asc' },
  });

  return NextResponse.json({ municipios });
}

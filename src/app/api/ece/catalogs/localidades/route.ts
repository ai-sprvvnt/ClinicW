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
  const cveMun = searchParams.get('cve_mun')?.trim();
  const q = searchParams.get('q')?.trim();
  const limit = Number(searchParams.get('limit') || 200);
  const page = Number(searchParams.get('page') || 0);

  if (!cveEnt || cveEnt.length !== 2 || !cveMun || cveMun.length !== 3) {
    return NextResponse.json({ message: 'cve_ent y cve_mun son requeridos.' }, { status: 400 });
  }

  const take = Number.isFinite(limit) ? Math.min(limit, 500) : 200;
  const skip = Number.isFinite(page) && page > 0 ? page * take : 0;
  const localidades = await prisma.catLocalidad.findMany({
    where: {
      claveEntidad: cveEnt,
      claveMunicipio: cveMun,
      ...(q ? { nombre: { contains: q, mode: 'insensitive' } } : {}),
    },
    orderBy: { nombre: 'asc' },
    take: take + 1,
    skip,
  });

  const hasMore = localidades.length > take;
  return NextResponse.json({ localidades: localidades.slice(0, take), hasMore });
}

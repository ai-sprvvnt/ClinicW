import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady, requireEceModule } from '@/lib/ece/guard';
import { getModuleKeyForDocument } from '@/lib/ece/documents';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const { id } = await params;
  const documentId = id;
  const document = await prisma.clinicalDocument.findUnique({
    where: { id: documentId },
    select: { id: true, tipoDocumento: true },
  });
  if (!document) {
    return NextResponse.json({ message: 'Documento no encontrado.' }, { status: 404 });
  }

  const moduleKey = getModuleKeyForDocument(document.tipoDocumento);
  if (moduleKey) {
    const moduleGuard = await requireEceModule(moduleKey);
    if (moduleGuard.response) return moduleGuard.response;
  }

  const audit = await prisma.auditEvent.findMany({
    where: { documentId },
    orderBy: { fechaHora: 'desc' },
    take: 50,
    select: {
      id: true,
      accion: true,
      fechaHora: true,
      detalle: true,
      user: { select: { email: true } },
    },
  });

  return NextResponse.json({ audit });
}

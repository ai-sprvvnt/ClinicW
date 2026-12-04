import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady, requireEceModule } from '@/lib/ece/guard';
import { logAuditEvent } from '@/lib/ece/audit';
import { getModuleKeyForDocument } from '@/lib/ece/documents';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response, user } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const { id } = await params;
  const documentId = id;
  const document = await prisma.clinicalDocument.findUnique({ where: { id: documentId } });
  if (!document) {
    return NextResponse.json({ message: 'Documento no encontrado.' }, { status: 404 });
  }

  const moduleKey = getModuleKeyForDocument(document.tipoDocumento);
  if (moduleKey) {
    const moduleGuard = await requireEceModule(moduleKey);
    if (moduleGuard.response) return moduleGuard.response;
  }

  if (document.bloqueadoEdicion) {
    return NextResponse.json({ ok: true, locked: true });
  }

  await prisma.$transaction(async (tx) => {
    await tx.clinicalDocument.update({
      where: { id: document.id },
      data: { bloqueadoEdicion: true },
    });

    await logAuditEvent(
      {
        userId: user.id,
        medicalRecordId: document.medicalRecordId,
        documentId: document.id,
        accion: 'BLOQUEAR_DOCUMENTO',
        detalle: { tipo: document.tipoDocumento },
      },
      tx
    );
  });

  return NextResponse.json({ ok: true, locked: true });
}

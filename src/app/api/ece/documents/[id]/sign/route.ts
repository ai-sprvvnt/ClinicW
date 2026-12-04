import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady, requireEceModule } from '@/lib/ece/guard';
import { logAuditEvent } from '@/lib/ece/audit';
import { getDetailForDocument, getModuleKeyForDocument, hashDocumentIntegrity } from '@/lib/ece/documents';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response, user } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const { id } = await params;
  const documentId = id;
  const document = await prisma.clinicalDocument.findUnique({
    where: { id: documentId },
    include: {
      historiaClinica: true,
      notaEvolucion: true,
      consentimiento: true,
      hojaEnfermeria: true,
      auxiliarDiagnostico: true,
      interconsulta: true,
      referenciaTraslado: true,
    },
  });

  if (!document) {
    return NextResponse.json({ message: 'Documento no encontrado.' }, { status: 404 });
  }

  const moduleKey = getModuleKeyForDocument(document.tipoDocumento);
  if (moduleKey) {
    const moduleGuard = await requireEceModule(moduleKey);
    if (moduleGuard.response) return moduleGuard.response;
  }

  if (document.estatusDocumento === 'FIRMADO') {
    return NextResponse.json({ message: 'Documento ya firmado.' }, { status: 409 });
  }

  const detail = getDetailForDocument(document);
  const hashIntegridad = hashDocumentIntegrity({
    document: {
      id: document.id,
      medicalRecordId: document.medicalRecordId,
      tipoDocumento: document.tipoDocumento,
      version: document.version,
      fechaHoraCreacion: document.fechaHoraCreacion,
      elaboradoPorUsuarioId: document.elaboradoPorUsuarioId,
      nombreResponsable: document.nombreResponsable,
      cedulaResponsable: document.cedulaResponsable,
      nombrePacienteSnapshot: document.nombrePacienteSnapshot,
      edadSnapshot: document.edadSnapshot,
      sexoSnapshot: document.sexoSnapshot,
      numeroExpedienteSnapshot: document.numeroExpedienteSnapshot,
      numeroCama: document.numeroCama,
    },
    detail,
  });

  await prisma.$transaction(async (tx) => {
    await tx.clinicalDocument.update({
      where: { id: document.id },
      data: {
        firmadoPorUsuarioId: user.id,
        fechaHoraCierre: new Date(),
        estatusDocumento: 'FIRMADO',
        bloqueadoEdicion: true,
        hashIntegridad,
      },
    });

    await logAuditEvent(
      {
        userId: user.id,
        medicalRecordId: document.medicalRecordId,
        documentId: document.id,
        accion: 'FIRMAR_DOCUMENTO',
        detalle: { tipo: document.tipoDocumento },
      },
      tx
    );
  });

  return NextResponse.json({ ok: true, hashIntegridad });
}

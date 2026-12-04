import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady, requireEceModule } from '@/lib/ece/guard';
import { logAuditEvent } from '@/lib/ece/audit';
import { getDetailForDocument, getModuleKeyForDocument } from '@/lib/ece/documents';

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

  if (!document.bloqueadoEdicion && document.estatusDocumento !== 'FIRMADO') {
    return NextResponse.json({ message: 'Firma o bloquea el documento antes de versionar.' }, { status: 409 });
  }

  const detail = getDetailForDocument(document);
  if (!detail) {
    return NextResponse.json({ message: 'Detalle de documento no encontrado.' }, { status: 404 });
  }

  const newDocument = await prisma.$transaction(async (tx) => {
    const created = await tx.clinicalDocument.create({
      data: {
        medicalRecordId: document.medicalRecordId,
        tipoDocumento: document.tipoDocumento,
        elaboradoPorUsuarioId: user.id,
        nombreResponsable: document.nombreResponsable,
        cedulaResponsable: document.cedulaResponsable,
        nombrePacienteSnapshot: document.nombrePacienteSnapshot,
        edadSnapshot: document.edadSnapshot,
        sexoSnapshot: document.sexoSnapshot,
        numeroExpedienteSnapshot: document.numeroExpedienteSnapshot,
        numeroCama: document.numeroCama,
        documentoPadreId: document.id,
        version: document.version + 1,
        estatusDocumento: 'BORRADOR',
        bloqueadoEdicion: false,
        hashIntegridad: null,
      },
    });

    switch (document.tipoDocumento) {
      case 'HISTORIA_CLINICA': {
        const { documentId: _, ...data } = detail as any;
        await tx.clinicalHistory.create({ data: { ...data, documentId: created.id } });
        break;
      }
      case 'NOTA_EVOLUCION': {
        const { documentId: _, ...data } = detail as any;
        await tx.evolutionNote.create({ data: { ...data, documentId: created.id } });
        break;
      }
      case 'CONSENTIMIENTO_INFORMADO': {
        const { documentId: _, ...data } = detail as any;
        await tx.informedConsent.create({ data: { ...data, documentId: created.id } });
        break;
      }
      case 'HOJA_ENFERMERIA': {
        const { documentId: _, ...data } = detail as any;
        await tx.nursingSheet.create({ data: { ...data, documentId: created.id } });
        break;
      }
      case 'AUX_DIAGNOSTICO': {
        const { documentId: _, ...data } = detail as any;
        await tx.diagnosticAux.create({ data: { ...data, documentId: created.id } });
        break;
      }
      case 'INTERCONSULTA': {
        const { documentId: _, ...data } = detail as any;
        await tx.interconsult.create({ data: { ...data, documentId: created.id } });
        break;
      }
      case 'REFERENCIA_TRASLADO': {
        const { documentId: _, ...data } = detail as any;
        await tx.referralTransfer.create({ data: { ...data, documentId: created.id } });
        break;
      }
      default:
        break;
    }

    if (document.estatusDocumento !== 'FIRMADO') {
      await tx.clinicalDocument.update({
        where: { id: document.id },
        data: { estatusDocumento: 'VERSIONADO', bloqueadoEdicion: true },
      });
    }

    await logAuditEvent(
      {
        userId: user.id,
        medicalRecordId: document.medicalRecordId,
        documentId: created.id,
        accion: 'VERSIONAR_DOCUMENTO',
        detalle: { tipo: document.tipoDocumento, documentoPadreId: document.id },
      },
      tx
    );

    return created;
  });

  return NextResponse.json({ document: newDocument });
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceModule } from '@/lib/ece/guard';
import { logAuditEvent } from '@/lib/ece/audit';

function normalizeText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export async function POST(req: Request) {
  const { response, user } = await requireUser();
  if (response) return response;
  const guard = await requireEceModule('modAuxDiagnostico');
  if (guard.response) return guard.response;

  const body = await req.json();
  const medicalRecordId = String(body.medicalRecordId || '').trim();
  if (!medicalRecordId) {
    return NextResponse.json({ message: 'medicalRecordId es requerido.' }, { status: 400 });
  }

  const record = await prisma.medicalRecord.findUnique({
    where: { id: medicalRecordId },
    include: { patient: true },
  });
  if (!record) {
    return NextResponse.json({ message: 'Expediente no encontrado.' }, { status: 404 });
  }

  const requiredFields = ['fechaHoraEstudio', 'identificacionSolicitante', 'estudioSolicitado', 'problemaClinicoEstudio', 'resultadosEstudio', 'identificacionRealizador', 'nombreInformante'];
  const missing = requiredFields.filter((f) => !normalizeText(body[f]));
  if (missing.length > 0) {
    return NextResponse.json({ message: 'Faltan campos obligatorios.', missing }, { status: 400 });
  }

  const patientName = `${record.patient.nombre} ${record.patient.primerApellido} ${record.patient.segundoApellido || ''}`.trim();
  const edad = Math.max(0, Math.floor((Date.now() - new Date(record.patient.fechaNacimiento).getTime()) / (365.25 * 24 * 3600 * 1000)));

  const aux = await prisma.$transaction(async (tx) => {
    const document = await tx.clinicalDocument.create({
      data: {
        medicalRecordId,
        tipoDocumento: 'AUX_DIAGNOSTICO',
        elaboradoPorUsuarioId: user.id,
        nombreResponsable: patientName,
        nombrePacienteSnapshot: patientName,
        edadSnapshot: edad,
        sexoSnapshot: record.patient.sexo,
        numeroExpedienteSnapshot: record.numeroExpediente,
      },
    });

    const detail = await tx.diagnosticAux.create({
      data: {
        documentId: document.id,
        fechaHoraEstudio: new Date(body.fechaHoraEstudio),
        identificacionSolicitante: normalizeText(body.identificacionSolicitante),
        estudioSolicitado: normalizeText(body.estudioSolicitado),
        problemaClinicoEstudio: normalizeText(body.problemaClinicoEstudio),
        resultadosEstudio: normalizeText(body.resultadosEstudio),
        incidentesAccidentes: normalizeText(body.incidentesAccidentes) || null,
        identificacionRealizador: normalizeText(body.identificacionRealizador),
        nombreInformante: normalizeText(body.nombreInformante),
      },
    });

    await logAuditEvent(
      {
        userId: user.id,
        medicalRecordId,
        documentId: document.id,
        accion: 'CREAR_DOCUMENTO',
        detalle: { tipo: 'AUX_DIAGNOSTICO' },
      },
      tx
    );

    return { document, detail };
  });

  return NextResponse.json({ document: aux.document, detail: aux.detail });
}

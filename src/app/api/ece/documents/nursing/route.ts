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
  const guard = await requireEceModule('modHojaEnfermeria');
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

  const patientName = `${record.patient.nombre} ${record.patient.primerApellido} ${record.patient.segundoApellido || ''}`.trim();
  const edad = Math.max(0, Math.floor((Date.now() - new Date(record.patient.fechaNacimiento).getTime()) / (365.25 * 24 * 3600 * 1000)));

  const sheet = await prisma.$transaction(async (tx) => {
    const document = await tx.clinicalDocument.create({
      data: {
        medicalRecordId,
        tipoDocumento: 'HOJA_ENFERMERIA',
        elaboradoPorUsuarioId: user.id,
        nombreResponsable: patientName,
        nombrePacienteSnapshot: patientName,
        edadSnapshot: edad,
        sexoSnapshot: record.patient.sexo,
        numeroExpedienteSnapshot: record.numeroExpediente,
      },
    });

    const detail = await tx.nursingSheet.create({
      data: {
        documentId: document.id,
        habitusExterior: normalizeText(body.habitusExterior) || null,
        graficaSignosVitalesJson: body.graficaSignosVitalesJson || null,
        ministracionMedicamentosJson: body.ministracionMedicamentosJson || null,
        procedimientosRealizados: normalizeText(body.procedimientosRealizados) || null,
        valoracionDolor: normalizeText(body.valoracionDolor) || null,
        nivelRiesgoCaidas: normalizeText(body.nivelRiesgoCaidas) || null,
        observaciones: normalizeText(body.observaciones) || null,
      },
    });

    await logAuditEvent(
      {
        userId: user.id,
        medicalRecordId,
        documentId: document.id,
        accion: 'CREAR_DOCUMENTO',
        detalle: { tipo: 'HOJA_ENFERMERIA' },
      },
      tx
    );

    return { document, detail };
  });

  return NextResponse.json({ document: sheet.document, detail: sheet.detail });
}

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
  const guard = await requireEceModule('modNotaEvolucion');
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

  const requiredFields = ['evolucionCuadroClinico', 'diagnosticos', 'pronostico', 'tratamientoIndicaciones'];
  const missing = requiredFields.filter((f) => !normalizeText(body[f]));
  if (missing.length > 0) {
    return NextResponse.json({ message: 'Faltan campos obligatorios.', missing }, { status: 400 });
  }

  const patientName = `${record.patient.nombre} ${record.patient.primerApellido} ${record.patient.segundoApellido || ''}`.trim();
  const edad = Math.max(0, Math.floor((Date.now() - new Date(record.patient.fechaNacimiento).getTime()) / (365.25 * 24 * 3600 * 1000)));

  const note = await prisma.$transaction(async (tx) => {
    const document = await tx.clinicalDocument.create({
      data: {
        medicalRecordId,
        tipoDocumento: 'NOTA_EVOLUCION',
        elaboradoPorUsuarioId: user.id,
        nombreResponsable: patientName,
        nombrePacienteSnapshot: patientName,
        edadSnapshot: edad,
        sexoSnapshot: record.patient.sexo,
        numeroExpedienteSnapshot: record.numeroExpediente,
      },
    });

    const detail = await tx.evolutionNote.create({
      data: {
        documentId: document.id,
        evolucionCuadroClinico: normalizeText(body.evolucionCuadroClinico),
        signosVitalesJson: body.signosVitalesJson || null,
        resultadosRelevantes: normalizeText(body.resultadosRelevantes) || null,
        diagnosticos: normalizeText(body.diagnosticos),
        pronostico: normalizeText(body.pronostico),
        tratamientoIndicaciones: normalizeText(body.tratamientoIndicaciones),
      },
    });

    await tx.medicalRecord.update({
      where: { id: medicalRecordId },
      data: { fechaUltimoActoMedico: new Date() },
    });

    await logAuditEvent(
      {
        userId: user.id,
        medicalRecordId,
        documentId: document.id,
        accion: 'CREAR_DOCUMENTO',
        detalle: { tipo: 'NOTA_EVOLUCION' },
      },
      tx
    );

    return { document, detail };
  });

  return NextResponse.json({ document: note.document, detail: note.detail });
}

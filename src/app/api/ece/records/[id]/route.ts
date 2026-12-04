import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady } from '@/lib/ece/guard';
import { logAuditEvent } from '@/lib/ece/audit';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response, user } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const { id } = await params;
  const recordId = String(id || '').trim();
  if (!recordId) {
    return NextResponse.json({ message: 'recordId es requerido.' }, { status: 400 });
  }

  const record = await prisma.medicalRecord.findUnique({
    where: { id: recordId },
    include: { patient: true },
  });

  if (!record) {
    return NextResponse.json({ message: 'Expediente no encontrado.' }, { status: 404 });
  }

  await logAuditEvent({
    userId: user.id,
    patientId: record.patientId,
    medicalRecordId: record.id,
    accion: 'CONSULTAR_EXPEDIENTE',
  });

  return NextResponse.json({
    record: {
      id: record.id,
      numeroExpediente: record.numeroExpediente,
      estado: record.estado,
      patient: {
        id: record.patient.id,
        curp: record.patient.curp,
        nombre: record.patient.nombre,
        primerApellido: record.patient.primerApellido,
        segundoApellido: record.patient.segundoApellido,
      },
    },
  });
}

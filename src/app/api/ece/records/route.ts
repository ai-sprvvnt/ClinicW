import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady } from '@/lib/ece/guard';
import { getEstablishment } from '@/lib/ece/establishment';
import { logAuditEvent } from '@/lib/ece/audit';

export async function GET(req: Request) {
  const { response, user } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const { searchParams } = new URL(req.url);
  const patientId = searchParams.get('patientId')?.trim();
  if (!patientId) {
    return NextResponse.json({ message: 'patientId es requerido.' }, { status: 400 });
  }

  const records = await prisma.medicalRecord.findMany({
    where: { patientId },
    orderBy: { createdAt: 'desc' },
  });

  await logAuditEvent({
    userId: user.id,
    patientId,
    accion: 'CONSULTAR_EXPEDIENTES',
  });

  return NextResponse.json({ records });
}

export async function POST(req: Request) {
  const { response, user } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const body = await req.json();
  const patientId = String(body.patientId || '').trim();
  const numeroExpediente = String(body.numeroExpediente || '').trim();
  const observaciones = typeof body.observaciones === 'string' ? body.observaciones.trim() : null;

  if (!patientId || !numeroExpediente) {
    return NextResponse.json({ message: 'patientId y numeroExpediente son obligatorios.' }, { status: 400 });
  }

  const establishment = await getEstablishment();
  if (!establishment) {
    return NextResponse.json({ message: 'Establecimiento no configurado.' }, { status: 409 });
  }

  const activeExisting = await prisma.medicalRecord.findFirst({
    where: {
      patientId,
      establishmentId: establishment.id,
      estado: 'ACTIVO',
    },
  });
  if (activeExisting) {
    return NextResponse.json({ message: 'Ya existe un expediente activo para este paciente.' }, { status: 409 });
  }

  try {
    const record = await prisma.medicalRecord.create({
      data: {
        patientId,
        establishmentId: establishment.id,
        numeroExpediente,
        observaciones,
      },
    });

    await logAuditEvent({
      userId: user.id,
      patientId,
      medicalRecordId: record.id,
      accion: 'ABRIR_EXPEDIENTE',
    });

    return NextResponse.json({ record });
  } catch (error: any) {
    return NextResponse.json({ message: 'No se pudo abrir el expediente.' }, { status: 400 });
  }
}

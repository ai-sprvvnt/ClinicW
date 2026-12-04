import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady } from '@/lib/ece/guard';

const VALID_TYPES = [
  'HISTORIA_CLINICA',
  'NOTA_EVOLUCION',
  'CONSENTIMIENTO_INFORMADO',
  'HOJA_ENFERMERIA',
  'AUX_DIAGNOSTICO',
  'INTERCONSULTA',
  'REFERENCIA_TRASLADO',
] as const;

export async function GET(req: Request) {
  const { response } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const { searchParams } = new URL(req.url);
  const recordId = searchParams.get('recordId')?.trim() || '';
  const type = searchParams.get('type')?.trim() || '';
  if (!recordId || !type || !VALID_TYPES.includes(type as any)) {
    return NextResponse.json({ message: 'recordId y type son obligatorios.' }, { status: 400 });
  }

  const document = await prisma.clinicalDocument.findFirst({
    where: { medicalRecordId: recordId, tipoDocumento: type as any },
    orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      version: true,
      estatusDocumento: true,
      bloqueadoEdicion: true,
      fechaHoraCreacion: true,
      fechaHoraCierre: true,
      hashIntegridad: true,
    },
  });

  return NextResponse.json({ document });
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/api-auth';
import { requireEceReady } from '@/lib/ece/guard';
import { logAuditEvent } from '@/lib/ece/audit';

const TYPE_LABELS: Record<string, string> = {
  HISTORIA_CLINICA: 'Historia clínica',
  NOTA_EVOLUCION: 'Nota de evolución',
  CONSENTIMIENTO_INFORMADO: 'Consentimiento informado',
  HOJA_ENFERMERIA: 'Hoja de enfermería',
  AUX_DIAGNOSTICO: 'Auxiliar diagnóstico',
  INTERCONSULTA: 'Interconsulta',
  REFERENCIA_TRASLADO: 'Referencia / Traslado',
};

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response, user } = await requireUser();
  if (response) return response;
  const guard = await requireEceReady();
  if (guard.response) return guard.response;

  const { id } = await params;
  const recordId = String(id || '').trim();
  if (!recordId) {
    return NextResponse.json({ message: 'recordId es requerido.' }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type')?.trim() || '';
  const status = searchParams.get('status')?.trim() || '';
  const author = searchParams.get('author')?.trim() || '';
  const signer = searchParams.get('signer')?.trim() || '';
  const createdFrom = searchParams.get('createdFrom')?.trim() || '';
  const createdTo = searchParams.get('createdTo')?.trim() || '';
  const signedFrom = searchParams.get('signedFrom')?.trim() || '';
  const signedTo = searchParams.get('signedTo')?.trim() || '';
  const limit = Math.min(Math.max(Number(searchParams.get('limit') || 20), 5), 100);
  const page = Math.max(Number(searchParams.get('page') || 0), 0);

  const createdAtFilter: { gte?: Date; lte?: Date } = {};
  if (createdFrom) createdAtFilter.gte = new Date(createdFrom);
  if (createdTo) createdAtFilter.lte = new Date(createdTo);
  const signedAtFilter: { gte?: Date; lte?: Date } = {};
  if (signedFrom) signedAtFilter.gte = new Date(signedFrom);
  if (signedTo) signedAtFilter.lte = new Date(signedTo);

  const documents = await prisma.clinicalDocument.findMany({
    where: {
      medicalRecordId: recordId,
      ...(type ? { tipoDocumento: type as any } : {}),
      ...(status ? { estatusDocumento: status as any } : {}),
      ...(author
        ? {
            elaboradoPor: {
              email: { contains: author, mode: 'insensitive' },
            },
          }
        : {}),
      ...(signer
        ? {
            firmadoPor: {
              email: { contains: signer, mode: 'insensitive' },
            },
          }
        : {}),
      ...(createdFrom || createdTo ? { fechaHoraCreacion: createdAtFilter } : {}),
      ...(signedFrom || signedTo ? { fechaHoraCierre: signedAtFilter } : {}),
    },
    orderBy: [{ tipoDocumento: 'asc' }, { version: 'desc' }],
    skip: page * limit,
    take: limit + 1,
    select: {
      id: true,
      tipoDocumento: true,
      version: true,
      estatusDocumento: true,
      bloqueadoEdicion: true,
      fechaHoraCreacion: true,
      fechaHoraCierre: true,
      elaboradoPor: { select: { email: true } },
      firmadoPor: { select: { email: true } },
    },
  });

  await logAuditEvent({
    userId: user.id,
    medicalRecordId: recordId,
    accion: 'CONSULTAR_DOCUMENTOS',
  });

  const hasMore = documents.length > limit;
  const items = documents.slice(0, limit);

  return NextResponse.json({
    page,
    limit,
    hasMore,
    documents: items.map((doc) => ({
      ...doc,
      tipoDocumentoLabel: TYPE_LABELS[doc.tipoDocumento] || doc.tipoDocumento,
    })),
  });
}

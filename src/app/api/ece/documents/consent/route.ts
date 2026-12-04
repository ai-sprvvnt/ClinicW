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
  const guard = await requireEceModule('modConsentimiento');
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

  const requiredFields = [
    'nombreEstablecimiento',
    'tituloDocumento',
    'lugarEmision',
    'fechaEmision',
    'actoAutorizado',
    'riesgosBeneficios',
    'autorizacionContingencias',
    'otorganteNombre',
    'otorganteTipo',
    'medicoNombre',
  ];
  const missing = requiredFields.filter((f) => !normalizeText(body[f]));
  if (missing.length > 0) {
    return NextResponse.json({ message: 'Faltan campos obligatorios.', missing }, { status: 400 });
  }

  const patientName = `${record.patient.nombre} ${record.patient.primerApellido} ${record.patient.segundoApellido || ''}`.trim();
  const edad = Math.max(0, Math.floor((Date.now() - new Date(record.patient.fechaNacimiento).getTime()) / (365.25 * 24 * 3600 * 1000)));

  const consent = await prisma.$transaction(async (tx) => {
    const document = await tx.clinicalDocument.create({
      data: {
        medicalRecordId,
        tipoDocumento: 'CONSENTIMIENTO_INFORMADO',
        elaboradoPorUsuarioId: user.id,
        nombreResponsable: patientName,
        nombrePacienteSnapshot: patientName,
        edadSnapshot: edad,
        sexoSnapshot: record.patient.sexo,
        numeroExpedienteSnapshot: record.numeroExpediente,
      },
    });

    const detail = await tx.informedConsent.create({
      data: {
        documentId: document.id,
        nombreInstitucion: normalizeText(body.nombreInstitucion) || null,
        nombreEstablecimiento: normalizeText(body.nombreEstablecimiento),
        tituloDocumento: normalizeText(body.tituloDocumento),
        lugarEmision: normalizeText(body.lugarEmision),
        fechaEmision: new Date(body.fechaEmision),
        actoAutorizado: normalizeText(body.actoAutorizado),
        riesgosBeneficios: normalizeText(body.riesgosBeneficios),
        autorizacionContingencias: normalizeText(body.autorizacionContingencias),
        otorganteNombre: normalizeText(body.otorganteNombre),
        otorganteTipo: normalizeText(body.otorganteTipo),
        otorganteFirmaRef: normalizeText(body.otorganteFirmaRef) || null,
        medicoNombre: normalizeText(body.medicoNombre),
        medicoFirmaRef: normalizeText(body.medicoFirmaRef) || null,
        testigo1Nombre: normalizeText(body.testigo1Nombre) || null,
        testigo1FirmaRef: normalizeText(body.testigo1FirmaRef) || null,
        testigo2Nombre: normalizeText(body.testigo2Nombre) || null,
        testigo2FirmaRef: normalizeText(body.testigo2FirmaRef) || null,
      },
    });

    await logAuditEvent(
      {
        userId: user.id,
        medicalRecordId,
        documentId: document.id,
        accion: 'CREAR_DOCUMENTO',
        detalle: { tipo: 'CONSENTIMIENTO_INFORMADO' },
      },
      tx
    );

    return { document, detail };
  });

  return NextResponse.json({ document: consent.document, detail: consent.detail });
}

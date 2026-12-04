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
  const guard = await requireEceModule('modHistoriaClinica');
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

  const requiredFields = [
    'antecedentesHeredoFamiliares',
    'antecedentesPersonalesPatologicos',
    'antecedentesPersonalesNoPatologicos',
    'padecimientoActual',
    'interrogatorioAparatosSistemas',
    'diagnosticos',
    'pronostico',
    'indicacionTerapeutica',
  ];

  const missing = requiredFields.filter((f) => !normalizeText(body[f]));
  if (missing.length > 0) {
    return NextResponse.json({ message: 'Faltan campos obligatorios.', missing }, { status: 400 });
  }

  const history = await prisma.$transaction(async (tx) => {
    const document = await tx.clinicalDocument.create({
      data: {
        medicalRecordId,
        tipoDocumento: 'HISTORIA_CLINICA',
        elaboradoPorUsuarioId: user.id,
        nombreResponsable: patientName,
        nombrePacienteSnapshot: patientName,
        edadSnapshot: edad,
        sexoSnapshot: record.patient.sexo,
        numeroExpedienteSnapshot: record.numeroExpediente,
      },
    });

    const detail = await tx.clinicalHistory.create({
      data: {
        documentId: document.id,
        fichaIdentificacionJson: body.fichaIdentificacionJson || {},
        grupoEtnico: normalizeText(body.grupoEtnico) || null,
        antecedentesHeredoFamiliares: normalizeText(body.antecedentesHeredoFamiliares),
        antecedentesPersonalesPatologicos: normalizeText(body.antecedentesPersonalesPatologicos),
        antecedentesPersonalesNoPatologicos: normalizeText(body.antecedentesPersonalesNoPatologicos),
        padecimientoActual: normalizeText(body.padecimientoActual),
        interrogatorioAparatosSistemas: normalizeText(body.interrogatorioAparatosSistemas),
        habitusExterior: normalizeText(body.habitusExterior) || null,
        temperatura: body.temperatura ? Number(body.temperatura) : null,
        tensionArterial: normalizeText(body.tensionArterial) || null,
        frecuenciaCardiaca: body.frecuenciaCardiaca ? Number(body.frecuenciaCardiaca) : null,
        frecuenciaRespiratoria: body.frecuenciaRespiratoria ? Number(body.frecuenciaRespiratoria) : null,
        peso: body.peso ? Number(body.peso) : null,
        talla: body.talla ? Number(body.talla) : null,
        exploracionCabeza: normalizeText(body.exploracionCabeza) || null,
        exploracionCuello: normalizeText(body.exploracionCuello) || null,
        exploracionTorax: normalizeText(body.exploracionTorax) || null,
        exploracionAbdomen: normalizeText(body.exploracionAbdomen) || null,
        exploracionMiembros: normalizeText(body.exploracionMiembros) || null,
        exploracionGenitales: normalizeText(body.exploracionGenitales) || null,
        resultadosPreviosActuales: normalizeText(body.resultadosPreviosActuales) || null,
        diagnosticos: normalizeText(body.diagnosticos),
        pronostico: normalizeText(body.pronostico),
        indicacionTerapeutica: normalizeText(body.indicacionTerapeutica),
      },
    });

    await logAuditEvent(
      {
        userId: user.id,
        medicalRecordId,
        documentId: document.id,
        accion: 'CREAR_DOCUMENTO',
        detalle: { tipo: 'HISTORIA_CLINICA' },
      },
      tx
    );

    return { document, detail };
  });

  return NextResponse.json({ document: history.document, detail: history.detail });
}

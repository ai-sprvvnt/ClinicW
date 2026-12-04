import { createHash } from 'crypto';
import { Prisma, ClinicalDocumentType as PrismaClinicalDocumentType } from '@prisma/client';

export type ClinicalDocumentType = PrismaClinicalDocumentType;

export function getModuleKeyForDocument(type: ClinicalDocumentType) {
  switch (type) {
    case 'HISTORIA_CLINICA':
      return 'modHistoriaClinica';
    case 'NOTA_EVOLUCION':
      return 'modNotaEvolucion';
    case 'CONSENTIMIENTO_INFORMADO':
      return 'modConsentimiento';
    case 'HOJA_ENFERMERIA':
      return 'modHojaEnfermeria';
    case 'AUX_DIAGNOSTICO':
      return 'modAuxDiagnostico';
    case 'INTERCONSULTA':
      return 'modInterconsulta';
    case 'REFERENCIA_TRASLADO':
      return 'modReferenciaTraslado';
    default:
      return null;
  }
}

export function getDetailForDocument(doc: Prisma.ClinicalDocumentGetPayload<{
  include: {
    historiaClinica: true;
    notaEvolucion: true;
    consentimiento: true;
    hojaEnfermeria: true;
    auxiliarDiagnostico: true;
    interconsulta: true;
    referenciaTraslado: true;
  };
}>) {
  switch (doc.tipoDocumento) {
    case 'HISTORIA_CLINICA':
      return doc.historiaClinica;
    case 'NOTA_EVOLUCION':
      return doc.notaEvolucion;
    case 'CONSENTIMIENTO_INFORMADO':
      return doc.consentimiento;
    case 'HOJA_ENFERMERIA':
      return doc.hojaEnfermeria;
    case 'AUX_DIAGNOSTICO':
      return doc.auxiliarDiagnostico;
    case 'INTERCONSULTA':
      return doc.interconsulta;
    case 'REFERENCIA_TRASLADO':
      return doc.referenciaTraslado;
    default:
      return null;
  }
}

function normalizeForHash(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map((item) => normalizeForHash(item));
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return Object.keys(obj)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = normalizeForHash(obj[key]);
        return acc;
      }, {});
  }
  return value;
}

export function hashDocumentIntegrity(payload: unknown) {
  const normalized = normalizeForHash(payload);
  const json = JSON.stringify(normalized);
  return createHash('sha256').update(json).digest('hex');
}

import { NextResponse } from 'next/server';
import { isEceEnabled } from '@/lib/ece/feature';
import { getEstablishment, hasEstablishment } from '@/lib/ece/establishment';

export async function requireEceReady() {
  if (!isEceEnabled()) {
    return { response: NextResponse.json({ message: 'ECE deshabilitado.' }, { status: 403 }) };
  }
  const ready = await hasEstablishment();
  if (!ready) {
    return { response: NextResponse.json({ message: 'Falta configurar el establecimiento.' }, { status: 409 }) };
  }
  return { response: null };
}

type ModuleKey =
  | 'modHistoriaClinica'
  | 'modNotaEvolucion'
  | 'modConsentimiento'
  | 'modHojaEnfermeria'
  | 'modAuxDiagnostico'
  | 'modInterconsulta'
  | 'modReferenciaTraslado';

export async function requireEceModule(key: ModuleKey) {
  const ready = await requireEceReady();
  if (ready.response) return ready;
  const establishment = await getEstablishment();
  if (!establishment) {
    return { response: NextResponse.json({ message: 'Establecimiento no configurado.' }, { status: 409 }) };
  }
  if (!establishment[key]) {
    return { response: NextResponse.json({ message: 'Módulo no habilitado.' }, { status: 403 }) };
  }
  return { response: null };
}

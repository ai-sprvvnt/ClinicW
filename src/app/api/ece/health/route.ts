import { NextResponse } from 'next/server';
import { isEceEnabled } from '@/lib/ece/feature';
import { hasEstablishment } from '@/lib/ece/establishment';

export async function GET() {
  const enabled = isEceEnabled();
  const establishmentReady = enabled ? await hasEstablishment() : false;
  return NextResponse.json({ enabled, establishmentReady });
}

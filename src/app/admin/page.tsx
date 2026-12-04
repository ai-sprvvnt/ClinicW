import { isEceEnabled } from '@/lib/ece/feature';
import { hasEstablishment } from '@/lib/ece/establishment';
import AdminClient from './admin-client';

export default async function AdminPage() {
  const eceEnabled = isEceEnabled();
  const eceReady = eceEnabled ? await hasEstablishment() : false;

  return <AdminClient initialEceEnabled={eceEnabled} initialEceReady={eceReady} />;
}

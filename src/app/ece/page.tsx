import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isEceEnabled } from '@/lib/ece/feature';
import { hasEstablishment } from '@/lib/ece/establishment';

export default async function EceHomePage() {
  const enabled = isEceEnabled();
  const establishmentReady = enabled ? await hasEstablishment() : false;
  if (enabled && establishmentReady) {
    redirect('/ece/patients');
  }

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col justify-center px-6 py-12">
      <h1 className="text-2xl font-semibold">Expediente Clínico Electrónico</h1>
      {!enabled ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Este módulo está deshabilitado en esta instalación. Para habilitarlo, activa
          <code className="ml-1 rounded bg-muted px-1.5 py-0.5 text-xs">ENABLE_ECE=true</code>.
        </p>
      ) : !establishmentReady ? (
        <p className="mt-3 text-sm text-muted-foreground">
          El módulo está habilitado, pero falta capturar los datos del establecimiento. Ve a
          <Link className="ml-1 text-primary underline underline-offset-4" href="/admin/establishment">
            Configuración de establecimiento
          </Link>
          .
        </p>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Módulo habilitado. Puedes iniciar con la captura de pacientes.
          <Link className="ml-1 text-primary underline underline-offset-4" href="/ece/patients">
            Ir a pacientes
          </Link>
          .
        </p>
      )}
    </main>
  );
}

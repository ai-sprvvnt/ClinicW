import type { Metadata } from 'next';
import { PT_Sans, Space_Grotesk } from 'next/font/google';

import './globals.css';

import { BookingsProvider } from '@/components/bookings-provider';
import { DoctorsProvider } from '@/components/doctors-provider';
import { RoomsProvider } from '@/components/rooms-provider';
import { SessionProvider } from '@/components/session-provider';
import { SettingsProvider } from '@/components/settings-provider';
import { EceStatusProvider } from '@/components/ece-status-provider';
import { SessionTimeoutWarning } from '@/components/session-timeout-warning';
import { Toaster } from '@/components/ui/toaster';
import { prisma } from '@/lib/db';
import { isEceEnabled } from '@/lib/ece/feature';
import { hasEstablishment } from '@/lib/ece/establishment';
import { getSessionUser } from '@/lib/auth';

const ptSans = PT_Sans({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-pt-sans',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-space-grotesk',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await prisma.clinicSettings.findUnique({ where: { id: 1 } });
  const clinicName = settings?.clinicName?.trim() || 'ClinicWise';
  return {
    title: clinicName,
    description: 'Gestion de Consultorios',
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await prisma.clinicSettings.findUnique({ where: { id: 1 } });
  const themePalette = settings?.themePalette || 'clinic';
  const sessionUser = await getSessionUser();
  const sessionDoctor =
    sessionUser?.role === 'DOCTOR' ? await prisma.doctor.findUnique({ where: { userId: sessionUser.id } }) : null;
  const sessionRole: 'ADMIN' | 'DOCTOR' = sessionUser?.role === 'ADMIN' ? 'ADMIN' : 'DOCTOR';
  const initialUser = sessionUser
    ? {
        id: sessionUser.id,
        email: sessionUser.email,
        role: sessionRole,
        isSuperAdmin: sessionUser.isSuperAdmin,
        canManageAdmins: sessionUser.canManageAdmins,
        displayName: sessionDoctor?.displayName || null,
      }
    : null;
  const eceEnabled = isEceEnabled();
  const eceReady = eceEnabled ? await hasEstablishment() : false;

  return (
    <html lang="en" suppressHydrationWarning data-palette={themePalette}>
      <body className={`${ptSans.variable} ${spaceGrotesk.variable} font-body antialiased bg-background`}>
        <SessionProvider initialUser={initialUser}>
          <EceStatusProvider enabled={eceEnabled} ready={eceReady}>
            <SettingsProvider>
              <RoomsProvider>
                <DoctorsProvider>
                  <BookingsProvider>
                    {children}
                    <SessionTimeoutWarning />
                  </BookingsProvider>
                </DoctorsProvider>
              </RoomsProvider>
            </SettingsProvider>
          </EceStatusProvider>
        </SessionProvider>
        <Toaster />
      </body>
    </html>
  );
}

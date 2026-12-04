'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';

type NavItem = {
  key: string;
  label: string;
  href: (recordId: string) => string;
};

const ITEMS: NavItem[] = [
  { key: 'history', label: 'Historia clínica', href: (id) => `/ece/history?recordId=${id}` },
  { key: 'evolution', label: 'Nota evolución', href: (id) => `/ece/evolution?recordId=${id}` },
  { key: 'consent', label: 'Consentimiento', href: (id) => `/ece/consent?recordId=${id}` },
  { key: 'nursing', label: 'Enfermería', href: (id) => `/ece/nursing?recordId=${id}` },
  { key: 'diagnostic', label: 'Aux diagnóstico', href: (id) => `/ece/diagnostic?recordId=${id}` },
  { key: 'interconsult', label: 'Interconsulta', href: (id) => `/ece/interconsult?recordId=${id}` },
  { key: 'referral', label: 'Referencia', href: (id) => `/ece/referral?recordId=${id}` },
];

type Props = {
  recordId: string;
  patientId?: string | null;
  current: string;
};

export function EceRecordNav({ recordId, patientId, current }: Props) {
  const backHref = patientId ? `/ece/records?patientId=${patientId}` : '/ece/records';
  const hasRecord = Boolean(recordId);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={backHref}>
        <Button variant="secondary" size="sm">
          Expedientes
        </Button>
      </Link>
      {ITEMS.map((item) => {
        const isActive = item.key === current;
        if (!hasRecord) {
          return (
            <Button key={item.key} variant="outline" size="sm" disabled>
              {item.label}
            </Button>
          );
        }
        return (
          <Link key={item.key} href={item.href(recordId)}>
            <Button variant={isActive ? 'default' : 'outline'} size="sm" disabled={isActive}>
              {item.label}
            </Button>
          </Link>
        );
      })}
    </div>
  );
}

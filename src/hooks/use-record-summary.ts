'use client';

import { useEffect, useState } from 'react';

type RecordSummary = {
  id: string;
  numeroExpediente: string;
  estado: string;
  patient: {
    id: string;
    curp: string;
    nombre: string;
    primerApellido: string;
    segundoApellido: string | null;
  };
};

export function useRecordSummary(recordId: string) {
  const [record, setRecord] = useState<RecordSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!recordId) return;
    let active = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/ece/records/${recordId}`, { credentials: 'include' });
        if (!res.ok) return;
        const data = await res.json();
        if (active) setRecord(data.record || null);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [recordId]);

  return { record, isLoading };
}

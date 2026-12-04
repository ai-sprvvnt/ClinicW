'use client';

import { useEffect, useState } from 'react';

type PatientSummary = {
  id: string;
  curp: string;
  primerApellido: string;
  segundoApellido: string | null;
  nombre: string;
};

export function usePatientSummary(patientId: string) {
  const [patient, setPatient] = useState<PatientSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!patientId) return;
    let active = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/ece/patients/${patientId}`, { credentials: 'include' });
        if (!res.ok) return;
        const data = await res.json();
        if (active) setPatient(data.patient || null);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [patientId]);

  return { patient, isLoading };
}

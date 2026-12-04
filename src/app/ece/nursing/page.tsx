'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, HeartPulse } from 'lucide-react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useRecordSummary } from '@/hooks/use-record-summary';
import { EceRecordNav } from '@/components/ece-record-nav';
import { EceDocumentActions } from '@/components/ece-document-actions';
import { EceDocumentAudit } from '@/components/ece-document-audit';

type NursingForm = {
  medicalRecordId: string;
  habitusExterior: string;
  procedimientosRealizados: string;
  observaciones: string;
};

const emptyForm: NursingForm = {
  medicalRecordId: '',
  habitusExterior: '',
  procedimientosRealizados: '',
  observaciones: '',
};

export default function EceNursingPage() {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('recordId') || '';
  const { toast } = useToast();
  const [form, setForm] = useState<NursingForm>(() => ({ ...emptyForm, medicalRecordId: recordId }));
  const [isSaving, setIsSaving] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const { record } = useRecordSummary(form.medicalRecordId);

  useEffect(() => {
    setForm((prev) => ({ ...prev, medicalRecordId: recordId }));
  }, [recordId]);

  const updateField = (key: keyof NursingForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    if (!form.medicalRecordId) {
      toast({ variant: 'destructive', title: 'Error', description: 'Expediente requerido.' });
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch('/api/ece/documents/nursing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo guardar.');
      }
      toast({ title: 'Listo', description: 'Hoja de enfermería creada.' });
      setForm((prev) => ({ ...prev, ...emptyForm, medicalRecordId: prev.medicalRecordId }));
      setRefreshToken((prev) => prev + 1);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error?.message || 'No se pudo guardar.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="container mx-auto p-6 space-y-8">
        <div className="flex items-center gap-4">
          <Link href={record?.patient?.id ? `/ece/records?patientId=${record.patient.id}` : '/ece/records'}>
            <Button variant="ghost" size="icon">
              <ArrowLeft />
            </Button>
          </Link>
          <div>
            <h2 className="text-3xl font-headline font-bold flex items-center gap-2">
              <HeartPulse className="h-6 w-6 text-primary" />
              Hoja de enfermería
            </h2>
            <p className="text-muted-foreground text-sm">
              Expediente: {record?.numeroExpediente || '—'}
              {record?.patient
                ? ` · Paciente: ${record.patient.nombre} ${record.patient.primerApellido} ${record.patient.segundoApellido || ''}`.trim()
                : ''}
            </p>
          </div>
        </div>
        <EceRecordNav
          recordId={form.medicalRecordId}
          patientId={record?.patient?.id || null}
          current="nursing"
        />
        <EceDocumentActions
          recordId={form.medicalRecordId}
          documentType="HOJA_ENFERMERIA"
          refreshToken={refreshToken}
        />
        <EceDocumentAudit
          recordId={form.medicalRecordId}
          documentType="HOJA_ENFERMERIA"
          refreshToken={refreshToken}
        />

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Registro general</CardTitle>
            <CardDescription>Campos básicos (puedes ampliarlos después).</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Input
              placeholder="Habitus exterior"
              value={form.habitusExterior}
              onChange={(e) => updateField('habitusExterior', e.target.value)}
            />
            <Input
              placeholder="Procedimientos realizados"
              value={form.procedimientosRealizados}
              onChange={(e) => updateField('procedimientosRealizados', e.target.value)}
            />
            <Input
              placeholder="Observaciones"
              value={form.observaciones}
              onChange={(e) => updateField('observaciones', e.target.value)}
            />
          </CardContent>
          <CardFooter>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar hoja'}
            </Button>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}

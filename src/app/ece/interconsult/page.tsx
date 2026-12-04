'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, MessagesSquare } from 'lucide-react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useRecordSummary } from '@/hooks/use-record-summary';
import { EceRecordNav } from '@/components/ece-record-nav';
import { EceDocumentActions } from '@/components/ece-document-actions';
import { EceDocumentAudit } from '@/components/ece-document-audit';

type InterconsultForm = {
  medicalRecordId: string;
  criterioDiagnostico: string;
  planEstudios: string;
  sugerenciasDiagnosticas: string;
  tratamientoSugerido: string;
  motivoConsulta: string;
};

const emptyForm: InterconsultForm = {
  medicalRecordId: '',
  criterioDiagnostico: '',
  planEstudios: '',
  sugerenciasDiagnosticas: '',
  tratamientoSugerido: '',
  motivoConsulta: '',
};

export default function EceInterconsultPage() {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('recordId') || '';
  const { toast } = useToast();
  const [form, setForm] = useState<InterconsultForm>(() => ({ ...emptyForm, medicalRecordId: recordId }));
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [refreshToken, setRefreshToken] = useState(0);
  const { record } = useRecordSummary(form.medicalRecordId);

  useEffect(() => {
    setForm((prev) => ({ ...prev, medicalRecordId: recordId }));
  }, [recordId]);

  const updateField = (key: keyof InterconsultForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.criterioDiagnostico.trim()) next.criterioDiagnostico = 'Obligatorio.';
    if (!form.motivoConsulta.trim()) next.motivoConsulta = 'Obligatorio.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/ece/documents/interconsult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo guardar.');
      }
      toast({ title: 'Listo', description: 'Interconsulta creada.' });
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
              <MessagesSquare className="h-6 w-6 text-primary" />
              Interconsulta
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
          current="interconsult"
        />
        <EceDocumentActions
          recordId={form.medicalRecordId}
          documentType="INTERCONSULTA"
          refreshToken={refreshToken}
        />
        <EceDocumentAudit
          recordId={form.medicalRecordId}
          documentType="INTERCONSULTA"
          refreshToken={refreshToken}
        />

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Datos básicos</CardTitle>
            <CardDescription>Campos mínimos para interconsulta.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Input
              placeholder="Criterio diagnóstico *"
              value={form.criterioDiagnostico}
              onChange={(e) => updateField('criterioDiagnostico', e.target.value)}
            />
            {errors.criterioDiagnostico && <p className="text-xs text-destructive">{errors.criterioDiagnostico}</p>}
            <Input
              placeholder="Plan de estudios"
              value={form.planEstudios}
              onChange={(e) => updateField('planEstudios', e.target.value)}
            />
            <Input
              placeholder="Sugerencias diagnósticas"
              value={form.sugerenciasDiagnosticas}
              onChange={(e) => updateField('sugerenciasDiagnosticas', e.target.value)}
            />
            <Input
              placeholder="Tratamiento sugerido"
              value={form.tratamientoSugerido}
              onChange={(e) => updateField('tratamientoSugerido', e.target.value)}
            />
            <Input
              placeholder="Motivo de consulta *"
              value={form.motivoConsulta}
              onChange={(e) => updateField('motivoConsulta', e.target.value)}
            />
            {errors.motivoConsulta && <p className="text-xs text-destructive">{errors.motivoConsulta}</p>}
          </CardContent>
          <CardFooter>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar interconsulta'}
            </Button>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}

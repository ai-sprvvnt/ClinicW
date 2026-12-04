'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ClipboardCheck } from 'lucide-react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useRecordSummary } from '@/hooks/use-record-summary';
import { EceRecordNav } from '@/components/ece-record-nav';
import { EceDocumentActions } from '@/components/ece-document-actions';
import { EceDocumentAudit } from '@/components/ece-document-audit';

type HistoryForm = {
  medicalRecordId: string;
  antecedentesHeredoFamiliares: string;
  antecedentesPersonalesPatologicos: string;
  antecedentesPersonalesNoPatologicos: string;
  padecimientoActual: string;
  interrogatorioAparatosSistemas: string;
  diagnosticos: string;
  pronostico: string;
  indicacionTerapeutica: string;
};

const emptyForm: HistoryForm = {
  medicalRecordId: '',
  antecedentesHeredoFamiliares: '',
  antecedentesPersonalesPatologicos: '',
  antecedentesPersonalesNoPatologicos: '',
  padecimientoActual: '',
  interrogatorioAparatosSistemas: '',
  diagnosticos: '',
  pronostico: '',
  indicacionTerapeutica: '',
};

export default function EceHistoryPage() {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('recordId') || '';
  const { toast } = useToast();
  const [form, setForm] = useState<HistoryForm>(() => ({ ...emptyForm, medicalRecordId: recordId }));
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [refreshToken, setRefreshToken] = useState(0);
  const { record } = useRecordSummary(form.medicalRecordId);

  useEffect(() => {
    setForm((prev) => ({ ...prev, medicalRecordId: recordId }));
  }, [recordId]);

  const updateField = (key: keyof HistoryForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.medicalRecordId) next.medicalRecordId = 'Expediente requerido.';
    if (!form.antecedentesHeredoFamiliares.trim()) next.antecedentesHeredoFamiliares = 'Obligatorio.';
    if (!form.antecedentesPersonalesPatologicos.trim()) next.antecedentesPersonalesPatologicos = 'Obligatorio.';
    if (!form.antecedentesPersonalesNoPatologicos.trim()) next.antecedentesPersonalesNoPatologicos = 'Obligatorio.';
    if (!form.padecimientoActual.trim()) next.padecimientoActual = 'Obligatorio.';
    if (!form.interrogatorioAparatosSistemas.trim()) next.interrogatorioAparatosSistemas = 'Obligatorio.';
    if (!form.diagnosticos.trim()) next.diagnosticos = 'Obligatorio.';
    if (!form.pronostico.trim()) next.pronostico = 'Obligatorio.';
    if (!form.indicacionTerapeutica.trim()) next.indicacionTerapeutica = 'Obligatorio.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/ece/documents/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo guardar.');
      }
      toast({ title: 'Listo', description: 'Historia clínica creada.' });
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
              <ClipboardCheck className="h-6 w-6 text-primary" />
              Historia clínica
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
          current="history"
        />
        <EceDocumentActions
          recordId={form.medicalRecordId}
          documentType="HISTORIA_CLINICA"
          refreshToken={refreshToken}
        />
        <EceDocumentAudit
          recordId={form.medicalRecordId}
          documentType="HISTORIA_CLINICA"
          refreshToken={refreshToken}
        />

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Contenido mínimo</CardTitle>
            <CardDescription>Campos obligatorios según NOM.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Input
              placeholder="Antecedentes heredo-familiares *"
              value={form.antecedentesHeredoFamiliares}
              onChange={(e) => updateField('antecedentesHeredoFamiliares', e.target.value)}
            />
            {errors.antecedentesHeredoFamiliares && (
              <p className="text-xs text-destructive">{errors.antecedentesHeredoFamiliares}</p>
            )}
            <Input
              placeholder="Antecedentes personales patológicos *"
              value={form.antecedentesPersonalesPatologicos}
              onChange={(e) => updateField('antecedentesPersonalesPatologicos', e.target.value)}
            />
            {errors.antecedentesPersonalesPatologicos && (
              <p className="text-xs text-destructive">{errors.antecedentesPersonalesPatologicos}</p>
            )}
            <Input
              placeholder="Antecedentes personales no patológicos *"
              value={form.antecedentesPersonalesNoPatologicos}
              onChange={(e) => updateField('antecedentesPersonalesNoPatologicos', e.target.value)}
            />
            {errors.antecedentesPersonalesNoPatologicos && (
              <p className="text-xs text-destructive">{errors.antecedentesPersonalesNoPatologicos}</p>
            )}
            <Input
              placeholder="Padecimiento actual *"
              value={form.padecimientoActual}
              onChange={(e) => updateField('padecimientoActual', e.target.value)}
            />
            {errors.padecimientoActual && <p className="text-xs text-destructive">{errors.padecimientoActual}</p>}
            <Input
              placeholder="Interrogatorio aparatos y sistemas *"
              value={form.interrogatorioAparatosSistemas}
              onChange={(e) => updateField('interrogatorioAparatosSistemas', e.target.value)}
            />
            {errors.interrogatorioAparatosSistemas && (
              <p className="text-xs text-destructive">{errors.interrogatorioAparatosSistemas}</p>
            )}
            <Input
              placeholder="Diagnósticos *"
              value={form.diagnosticos}
              onChange={(e) => updateField('diagnosticos', e.target.value)}
            />
            {errors.diagnosticos && <p className="text-xs text-destructive">{errors.diagnosticos}</p>}
            <Input
              placeholder="Pronóstico *"
              value={form.pronostico}
              onChange={(e) => updateField('pronostico', e.target.value)}
            />
            {errors.pronostico && <p className="text-xs text-destructive">{errors.pronostico}</p>}
            <Input
              placeholder="Indicación terapéutica *"
              value={form.indicacionTerapeutica}
              onChange={(e) => updateField('indicacionTerapeutica', e.target.value)}
            />
            {errors.indicacionTerapeutica && (
              <p className="text-xs text-destructive">{errors.indicacionTerapeutica}</p>
            )}
          </CardContent>
          <CardFooter>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar historia'}
            </Button>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}

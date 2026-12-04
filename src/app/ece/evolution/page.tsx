'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Stethoscope } from 'lucide-react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useRecordSummary } from '@/hooks/use-record-summary';
import { EceRecordNav } from '@/components/ece-record-nav';
import { EceDocumentActions } from '@/components/ece-document-actions';
import { EceDocumentAudit } from '@/components/ece-document-audit';

type EvolutionForm = {
  medicalRecordId: string;
  evolucionCuadroClinico: string;
  resultadosRelevantes: string;
  diagnosticos: string;
  pronostico: string;
  tratamientoIndicaciones: string;
};

const emptyForm: EvolutionForm = {
  medicalRecordId: '',
  evolucionCuadroClinico: '',
  resultadosRelevantes: '',
  diagnosticos: '',
  pronostico: '',
  tratamientoIndicaciones: '',
};

export default function EceEvolutionPage() {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('recordId') || '';
  const { toast } = useToast();
  const [form, setForm] = useState<EvolutionForm>(() => ({ ...emptyForm, medicalRecordId: recordId }));
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [refreshToken, setRefreshToken] = useState(0);
  const { record } = useRecordSummary(form.medicalRecordId);

  useEffect(() => {
    setForm((prev) => ({ ...prev, medicalRecordId: recordId }));
  }, [recordId]);

  const updateField = (key: keyof EvolutionForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.medicalRecordId) next.medicalRecordId = 'Expediente requerido.';
    if (!form.evolucionCuadroClinico.trim()) next.evolucionCuadroClinico = 'Obligatorio.';
    if (!form.diagnosticos.trim()) next.diagnosticos = 'Obligatorio.';
    if (!form.pronostico.trim()) next.pronostico = 'Obligatorio.';
    if (!form.tratamientoIndicaciones.trim()) next.tratamientoIndicaciones = 'Obligatorio.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/ece/documents/evolution', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo guardar.');
      }
      toast({ title: 'Listo', description: 'Nota de evolución creada.' });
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
              <Stethoscope className="h-6 w-6 text-primary" />
              Nota de evolución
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
          current="evolution"
        />
        <EceDocumentActions
          recordId={form.medicalRecordId}
          documentType="NOTA_EVOLUCION"
          refreshToken={refreshToken}
        />
        <EceDocumentAudit
          recordId={form.medicalRecordId}
          documentType="NOTA_EVOLUCION"
          refreshToken={refreshToken}
        />

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Contenido mínimo</CardTitle>
            <CardDescription>Campos obligatorios según NOM.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Input
              placeholder="Evolución y cuadro clínico *"
              value={form.evolucionCuadroClinico}
              onChange={(e) => updateField('evolucionCuadroClinico', e.target.value)}
            />
            {errors.evolucionCuadroClinico && (
              <p className="text-xs text-destructive">{errors.evolucionCuadroClinico}</p>
            )}
            <Input
              placeholder="Resultados relevantes"
              value={form.resultadosRelevantes}
              onChange={(e) => updateField('resultadosRelevantes', e.target.value)}
            />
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
              placeholder="Tratamiento e indicaciones *"
              value={form.tratamientoIndicaciones}
              onChange={(e) => updateField('tratamientoIndicaciones', e.target.value)}
            />
            {errors.tratamientoIndicaciones && (
              <p className="text-xs text-destructive">{errors.tratamientoIndicaciones}</p>
            )}
          </CardContent>
          <CardFooter>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar nota'}
            </Button>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Microscope } from 'lucide-react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useRecordSummary } from '@/hooks/use-record-summary';
import { EceRecordNav } from '@/components/ece-record-nav';
import { EceDocumentActions } from '@/components/ece-document-actions';
import { EceDocumentAudit } from '@/components/ece-document-audit';

type DiagnosticForm = {
  medicalRecordId: string;
  fechaHoraEstudio: string;
  identificacionSolicitante: string;
  estudioSolicitado: string;
  problemaClinicoEstudio: string;
  resultadosEstudio: string;
  incidentesAccidentes: string;
  identificacionRealizador: string;
  nombreInformante: string;
};

const emptyForm: DiagnosticForm = {
  medicalRecordId: '',
  fechaHoraEstudio: '',
  identificacionSolicitante: '',
  estudioSolicitado: '',
  problemaClinicoEstudio: '',
  resultadosEstudio: '',
  incidentesAccidentes: '',
  identificacionRealizador: '',
  nombreInformante: '',
};

export default function EceDiagnosticPage() {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('recordId') || '';
  const { toast } = useToast();
  const [form, setForm] = useState<DiagnosticForm>(() => ({ ...emptyForm, medicalRecordId: recordId }));
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [refreshToken, setRefreshToken] = useState(0);
  const { record } = useRecordSummary(form.medicalRecordId);

  useEffect(() => {
    setForm((prev) => ({ ...prev, medicalRecordId: recordId }));
  }, [recordId]);

  const updateField = (key: keyof DiagnosticForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    const required = [
      'fechaHoraEstudio',
      'identificacionSolicitante',
      'estudioSolicitado',
      'problemaClinicoEstudio',
      'resultadosEstudio',
      'identificacionRealizador',
      'nombreInformante',
    ];
    for (const key of required) {
      if (!form[key as keyof DiagnosticForm].trim()) next[key] = 'Obligatorio.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/ece/documents/diagnostic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo guardar.');
      }
      toast({ title: 'Listo', description: 'Auxiliar de diagnóstico creado.' });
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
              <Microscope className="h-6 w-6 text-primary" />
              Auxiliares de diagnóstico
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
          current="diagnostic"
        />
        <EceDocumentActions
          recordId={form.medicalRecordId}
          documentType="AUX_DIAGNOSTICO"
          refreshToken={refreshToken}
        />
        <EceDocumentAudit
          recordId={form.medicalRecordId}
          documentType="AUX_DIAGNOSTICO"
          refreshToken={refreshToken}
        />

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Reporte de estudio</CardTitle>
            <CardDescription>Campos obligatorios según NOM.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Input
              type="datetime-local"
              placeholder="Fecha y hora *"
              value={form.fechaHoraEstudio}
              onChange={(e) => updateField('fechaHoraEstudio', e.target.value)}
            />
            {errors.fechaHoraEstudio && <p className="text-xs text-destructive">{errors.fechaHoraEstudio}</p>}
            <Input
              placeholder="Solicitante *"
              value={form.identificacionSolicitante}
              onChange={(e) => updateField('identificacionSolicitante', e.target.value)}
            />
            {errors.identificacionSolicitante && (
              <p className="text-xs text-destructive">{errors.identificacionSolicitante}</p>
            )}
            <Input
              placeholder="Estudio solicitado *"
              value={form.estudioSolicitado}
              onChange={(e) => updateField('estudioSolicitado', e.target.value)}
            />
            {errors.estudioSolicitado && <p className="text-xs text-destructive">{errors.estudioSolicitado}</p>}
            <Input
              placeholder="Problema clínico en estudio *"
              value={form.problemaClinicoEstudio}
              onChange={(e) => updateField('problemaClinicoEstudio', e.target.value)}
            />
            {errors.problemaClinicoEstudio && (
              <p className="text-xs text-destructive">{errors.problemaClinicoEstudio}</p>
            )}
            <Input
              placeholder="Resultados *"
              value={form.resultadosEstudio}
              onChange={(e) => updateField('resultadosEstudio', e.target.value)}
            />
            {errors.resultadosEstudio && <p className="text-xs text-destructive">{errors.resultadosEstudio}</p>}
            <Input
              placeholder="Incidentes/accidentes"
              value={form.incidentesAccidentes}
              onChange={(e) => updateField('incidentesAccidentes', e.target.value)}
            />
            <Input
              placeholder="Realizador *"
              value={form.identificacionRealizador}
              onChange={(e) => updateField('identificacionRealizador', e.target.value)}
            />
            {errors.identificacionRealizador && (
              <p className="text-xs text-destructive">{errors.identificacionRealizador}</p>
            )}
            <Input
              placeholder="Informante *"
              value={form.nombreInformante}
              onChange={(e) => updateField('nombreInformante', e.target.value)}
            />
            {errors.nombreInformante && <p className="text-xs text-destructive">{errors.nombreInformante}</p>}
          </CardContent>
          <CardFooter>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar auxiliar'}
            </Button>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}

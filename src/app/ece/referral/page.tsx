'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Shuffle } from 'lucide-react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useRecordSummary } from '@/hooks/use-record-summary';
import { EceRecordNav } from '@/components/ece-record-nav';
import { EceDocumentActions } from '@/components/ece-document-actions';
import { EceDocumentAudit } from '@/components/ece-document-audit';

type ReferralForm = {
  medicalRecordId: string;
  establecimientoEnvia: string;
  establecimientoReceptor: string;
  motivoEnvio: string;
  impresionDiagnostica: string;
  terapeuticaEmpleada: string;
};

const emptyForm: ReferralForm = {
  medicalRecordId: '',
  establecimientoEnvia: '',
  establecimientoReceptor: '',
  motivoEnvio: '',
  impresionDiagnostica: '',
  terapeuticaEmpleada: '',
};

export default function EceReferralPage() {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('recordId') || '';
  const { toast } = useToast();
  const [form, setForm] = useState<ReferralForm>(() => ({ ...emptyForm, medicalRecordId: recordId }));
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [refreshToken, setRefreshToken] = useState(0);
  const { record } = useRecordSummary(form.medicalRecordId);

  useEffect(() => {
    setForm((prev) => ({ ...prev, medicalRecordId: recordId }));
  }, [recordId]);

  const updateField = (key: keyof ReferralForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.establecimientoEnvia.trim()) next.establecimientoEnvia = 'Obligatorio.';
    if (!form.establecimientoReceptor.trim()) next.establecimientoReceptor = 'Obligatorio.';
    if (!form.motivoEnvio.trim()) next.motivoEnvio = 'Obligatorio.';
    if (!form.impresionDiagnostica.trim()) next.impresionDiagnostica = 'Obligatorio.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/ece/documents/referral', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo guardar.');
      }
      toast({ title: 'Listo', description: 'Referencia/traslado creado.' });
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
              <Shuffle className="h-6 w-6 text-primary" />
              Referencia / Traslado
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
          current="referral"
        />
        <EceDocumentActions
          recordId={form.medicalRecordId}
          documentType="REFERENCIA_TRASLADO"
          refreshToken={refreshToken}
        />
        <EceDocumentAudit
          recordId={form.medicalRecordId}
          documentType="REFERENCIA_TRASLADO"
          refreshToken={refreshToken}
        />

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Datos básicos</CardTitle>
            <CardDescription>Campos mínimos para referencia o traslado.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Input
              placeholder="Establecimiento que envía *"
              value={form.establecimientoEnvia}
              onChange={(e) => updateField('establecimientoEnvia', e.target.value)}
            />
            {errors.establecimientoEnvia && <p className="text-xs text-destructive">{errors.establecimientoEnvia}</p>}
            <Input
              placeholder="Establecimiento receptor *"
              value={form.establecimientoReceptor}
              onChange={(e) => updateField('establecimientoReceptor', e.target.value)}
            />
            {errors.establecimientoReceptor && (
              <p className="text-xs text-destructive">{errors.establecimientoReceptor}</p>
            )}
            <Input
              placeholder="Motivo de envío *"
              value={form.motivoEnvio}
              onChange={(e) => updateField('motivoEnvio', e.target.value)}
            />
            {errors.motivoEnvio && <p className="text-xs text-destructive">{errors.motivoEnvio}</p>}
            <Input
              placeholder="Impresión diagnóstica *"
              value={form.impresionDiagnostica}
              onChange={(e) => updateField('impresionDiagnostica', e.target.value)}
            />
            {errors.impresionDiagnostica && <p className="text-xs text-destructive">{errors.impresionDiagnostica}</p>}
            <Input
              placeholder="Terapéutica empleada"
              value={form.terapeuticaEmpleada}
              onChange={(e) => updateField('terapeuticaEmpleada', e.target.value)}
            />
          </CardContent>
          <CardFooter>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar referencia'}
            </Button>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}

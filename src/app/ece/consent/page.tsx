'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, FileSignature } from 'lucide-react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useRecordSummary } from '@/hooks/use-record-summary';
import { EceRecordNav } from '@/components/ece-record-nav';
import { EceDocumentActions } from '@/components/ece-document-actions';
import { EceDocumentAudit } from '@/components/ece-document-audit';

type ConsentForm = {
  medicalRecordId: string;
  nombreInstitucion: string;
  nombreEstablecimiento: string;
  tituloDocumento: string;
  lugarEmision: string;
  fechaEmision: string;
  actoAutorizado: string;
  riesgosBeneficios: string;
  autorizacionContingencias: string;
  otorganteNombre: string;
  otorganteTipo: string;
  otorganteFirmaRef: string;
  medicoNombre: string;
  medicoFirmaRef: string;
  testigo1Nombre: string;
  testigo1FirmaRef: string;
  testigo2Nombre: string;
  testigo2FirmaRef: string;
};

const emptyForm: ConsentForm = {
  medicalRecordId: '',
  nombreInstitucion: '',
  nombreEstablecimiento: '',
  tituloDocumento: '',
  lugarEmision: '',
  fechaEmision: '',
  actoAutorizado: '',
  riesgosBeneficios: '',
  autorizacionContingencias: '',
  otorganteNombre: '',
  otorganteTipo: 'PACIENTE',
  otorganteFirmaRef: '',
  medicoNombre: '',
  medicoFirmaRef: '',
  testigo1Nombre: '',
  testigo1FirmaRef: '',
  testigo2Nombre: '',
  testigo2FirmaRef: '',
};

export default function EceConsentPage() {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('recordId') || '';
  const { toast } = useToast();
  const [form, setForm] = useState<ConsentForm>(() => ({ ...emptyForm, medicalRecordId: recordId }));
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [refreshToken, setRefreshToken] = useState(0);
  const { record } = useRecordSummary(form.medicalRecordId);

  useEffect(() => {
    setForm((prev) => ({ ...prev, medicalRecordId: recordId }));
  }, [recordId]);

  const updateField = (key: keyof ConsentForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    const required = [
      'nombreEstablecimiento',
      'tituloDocumento',
      'lugarEmision',
      'fechaEmision',
      'actoAutorizado',
      'riesgosBeneficios',
      'autorizacionContingencias',
      'otorganteNombre',
      'otorganteTipo',
      'medicoNombre',
    ];
    for (const key of required) {
      if (!form[key as keyof ConsentForm].trim()) next[key] = 'Obligatorio.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/ece/documents/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo guardar.');
      }
      toast({ title: 'Listo', description: 'Consentimiento informado creado.' });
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
              <FileSignature className="h-6 w-6 text-primary" />
              Consentimiento informado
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
          current="consent"
        />
        <EceDocumentActions
          recordId={form.medicalRecordId}
          documentType="CONSENTIMIENTO_INFORMADO"
          refreshToken={refreshToken}
        />
        <EceDocumentAudit
          recordId={form.medicalRecordId}
          documentType="CONSENTIMIENTO_INFORMADO"
          refreshToken={refreshToken}
        />

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Contenido mínimo</CardTitle>
            <CardDescription>Campos obligatorios según NOM.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Input
              placeholder="Institución"
              value={form.nombreInstitucion}
              onChange={(e) => updateField('nombreInstitucion', e.target.value)}
            />
            <Input
              placeholder="Establecimiento *"
              value={form.nombreEstablecimiento}
              onChange={(e) => updateField('nombreEstablecimiento', e.target.value)}
            />
            {errors.nombreEstablecimiento && <p className="text-xs text-destructive">{errors.nombreEstablecimiento}</p>}
            <Input
              placeholder="Título del documento *"
              value={form.tituloDocumento}
              onChange={(e) => updateField('tituloDocumento', e.target.value)}
            />
            {errors.tituloDocumento && <p className="text-xs text-destructive">{errors.tituloDocumento}</p>}
            <Input
              placeholder="Lugar de emisión *"
              value={form.lugarEmision}
              onChange={(e) => updateField('lugarEmision', e.target.value)}
            />
            {errors.lugarEmision && <p className="text-xs text-destructive">{errors.lugarEmision}</p>}
            <Input
              type="datetime-local"
              placeholder="Fecha y hora *"
              value={form.fechaEmision}
              onChange={(e) => updateField('fechaEmision', e.target.value)}
            />
            {errors.fechaEmision && <p className="text-xs text-destructive">{errors.fechaEmision}</p>}
            <Input
              placeholder="Acto autorizado *"
              value={form.actoAutorizado}
              onChange={(e) => updateField('actoAutorizado', e.target.value)}
            />
            {errors.actoAutorizado && <p className="text-xs text-destructive">{errors.actoAutorizado}</p>}
            <Input
              placeholder="Riesgos y beneficios *"
              value={form.riesgosBeneficios}
              onChange={(e) => updateField('riesgosBeneficios', e.target.value)}
            />
            {errors.riesgosBeneficios && <p className="text-xs text-destructive">{errors.riesgosBeneficios}</p>}
            <Input
              placeholder="Autorización para contingencias *"
              value={form.autorizacionContingencias}
              onChange={(e) => updateField('autorizacionContingencias', e.target.value)}
            />
            {errors.autorizacionContingencias && (
              <p className="text-xs text-destructive">{errors.autorizacionContingencias}</p>
            )}
            <Input
              placeholder="Otorgante (paciente/representante) *"
              value={form.otorganteNombre}
              onChange={(e) => updateField('otorganteNombre', e.target.value)}
            />
            {errors.otorganteNombre && <p className="text-xs text-destructive">{errors.otorganteNombre}</p>}
            <Input
              placeholder="Tipo de otorgante * (PACIENTE/REPRESENTANTE)"
              value={form.otorganteTipo}
              onChange={(e) => updateField('otorganteTipo', e.target.value)}
            />
            {errors.otorganteTipo && <p className="text-xs text-destructive">{errors.otorganteTipo}</p>}
            <Input
              placeholder="Médico *"
              value={form.medicoNombre}
              onChange={(e) => updateField('medicoNombre', e.target.value)}
            />
            {errors.medicoNombre && <p className="text-xs text-destructive">{errors.medicoNombre}</p>}
            <Input
              placeholder="Firma otorgante (ref)"
              value={form.otorganteFirmaRef}
              onChange={(e) => updateField('otorganteFirmaRef', e.target.value)}
            />
            <Input
              placeholder="Firma médico (ref)"
              value={form.medicoFirmaRef}
              onChange={(e) => updateField('medicoFirmaRef', e.target.value)}
            />
            <Input
              placeholder="Testigo 1"
              value={form.testigo1Nombre}
              onChange={(e) => updateField('testigo1Nombre', e.target.value)}
            />
            <Input
              placeholder="Firma testigo 1 (ref)"
              value={form.testigo1FirmaRef}
              onChange={(e) => updateField('testigo1FirmaRef', e.target.value)}
            />
            <Input
              placeholder="Testigo 2"
              value={form.testigo2Nombre}
              onChange={(e) => updateField('testigo2Nombre', e.target.value)}
            />
            <Input
              placeholder="Firma testigo 2 (ref)"
              value={form.testigo2FirmaRef}
              onChange={(e) => updateField('testigo2FirmaRef', e.target.value)}
            />
          </CardContent>
          <CardFooter>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar consentimiento'}
            </Button>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}

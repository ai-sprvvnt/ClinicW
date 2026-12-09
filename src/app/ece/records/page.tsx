'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, FileText, Loader2, Stethoscope, FileSignature, HeartPulse, Microscope, MessagesSquare, Shuffle } from 'lucide-react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { usePatientSummary } from '@/hooks/use-patient-summary';
import { EceRecordDocuments } from '@/components/ece-record-documents';

type RecordRow = {
  id: string;
  numeroExpediente: string;
  estado: string;
  createdAt: string;
};

export default function EceRecordsPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const patientId = searchParams.get('patientId') || '';
  const [loadedPatientId, setLoadedPatientId] = useState('');
  const isLoading = Boolean(patientId) && loadedPatientId !== patientId;
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [numeroExpediente, setNumeroExpediente] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [selectedRecordId, setSelectedRecordId] = useState<string>('');
  const [refreshToken, setRefreshToken] = useState(0);
  const { patient } = usePatientSummary(patientId);
  const hasActiveRecord = records.some((r) => r.estado === 'ACTIVO');
  const [modules, setModules] = useState<{
    modHistoriaClinica: boolean;
    modNotaEvolucion: boolean;
    modConsentimiento: boolean;
    modHojaEnfermeria: boolean;
    modAuxDiagnostico: boolean;
    modInterconsulta: boolean;
    modReferenciaTraslado: boolean;
  } | null>(null);

  const loadRecords = useCallback(async (targetPatientId: string) => {
    if (!targetPatientId) return;
    try {
      const res = await fetch(`/api/ece/records?patientId=${targetPatientId}`, { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      setRecords(data.records || []);
    } finally {
      setLoadedPatientId(targetPatientId);
    }
  }, []);

  useEffect(() => {
    if (patientId) void loadRecords(patientId);
  }, [loadRecords, patientId]);

  useEffect(() => {

    const loadModules = async () => {
      const res = await fetch('/api/ece/establishment', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.establishment) {
        setModules({
          modHistoriaClinica: data.establishment.modHistoriaClinica !== false,
          modNotaEvolucion: data.establishment.modNotaEvolucion !== false,
          modConsentimiento: data.establishment.modConsentimiento !== false,
          modHojaEnfermeria: data.establishment.modHojaEnfermeria !== false,
          modAuxDiagnostico: data.establishment.modAuxDiagnostico !== false,
          modInterconsulta: data.establishment.modInterconsulta === true,
          modReferenciaTraslado: data.establishment.modReferenciaTraslado === true,
        });
      }
    };
    void loadModules();
  }, []);

  const handleCreate = async () => {
    if (!patientId) {
      toast({ variant: 'destructive', title: 'Error', description: 'patientId es requerido.' });
      return;
    }
    if (!numeroExpediente.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'Número de expediente es obligatorio.' });
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch('/api/ece/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          patientId,
          numeroExpediente: numeroExpediente.trim(),
          observaciones: observaciones.trim() || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo abrir el expediente.');
      }
      toast({ title: 'Listo', description: 'Expediente abierto.' });
      setNumeroExpediente('');
      setObservaciones('');
      setRefreshToken((prev) => prev + 1);
      await loadRecords(patientId);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error?.message || 'No se pudo abrir el expediente.' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="container mx-auto p-6 space-y-8">
        <div className="flex items-center gap-4">
          <Link href="/ece/patients">
            <Button variant="ghost" size="icon">
              <ArrowLeft />
            </Button>
          </Link>
          <div>
            <h2 className="text-3xl font-headline font-bold flex items-center gap-2">
              <FileText className="h-6 w-6 text-primary" />
              Expedientes
            </h2>
            <p className="text-muted-foreground text-sm">
              Paciente:{' '}
              {patient
                ? `${patient.nombre} ${patient.primerApellido} ${patient.segundoApellido || ''}`.trim()
                : patientId || '—'}
            </p>
          </div>
        </div>

        {!hasActiveRecord && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl font-headline">Abrir expediente</CardTitle>
              <CardDescription>Se permite un expediente activo por paciente.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <Input
                placeholder="Número de expediente *"
                value={numeroExpediente}
                onChange={(e) => setNumeroExpediente(e.target.value)}
              />
              <Input
                placeholder="Observaciones"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
              />
            </CardContent>
            <CardFooter>
              <Button onClick={handleCreate} disabled={isSaving}>
                {isSaving ? 'Guardando...' : 'Abrir expediente'}
              </Button>
            </CardFooter>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Expedientes existentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {records.length === 0 && <p className="text-muted-foreground">Sin expedientes.</p>}
            {records.map((r) => (
              <div key={r.id} className="flex flex-col gap-3 rounded border px-3 py-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="font-medium">{r.numeroExpediente}</p>
                  <p className="text-xs text-muted-foreground">Estado: {r.estado}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant={selectedRecordId === r.id ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedRecordId(r.id)}
                  >
                    Ver documentos
                  </Button>
                  {modules?.modHistoriaClinica && (
                    <Link href={`/ece/history?recordId=${r.id}`}>
                      <Button variant="outline" size="sm">
                        Historia clínica
                      </Button>
                    </Link>
                  )}
                  {modules?.modNotaEvolucion && (
                    <Link href={`/ece/evolution?recordId=${r.id}`}>
                      <Button variant="outline" size="sm">
                        <Stethoscope className="mr-2 h-4 w-4" />
                        Nota evolución
                      </Button>
                    </Link>
                  )}
                  {modules?.modConsentimiento && (
                    <Link href={`/ece/consent?recordId=${r.id}`}>
                      <Button variant="outline" size="sm">
                        <FileSignature className="mr-2 h-4 w-4" />
                        Consentimiento
                      </Button>
                    </Link>
                  )}
                  {modules?.modHojaEnfermeria && (
                    <Link href={`/ece/nursing?recordId=${r.id}`}>
                      <Button variant="outline" size="sm">
                        <HeartPulse className="mr-2 h-4 w-4" />
                        Enfermería
                      </Button>
                    </Link>
                  )}
                  {modules?.modAuxDiagnostico && (
                    <Link href={`/ece/diagnostic?recordId=${r.id}`}>
                      <Button variant="outline" size="sm">
                        <Microscope className="mr-2 h-4 w-4" />
                        Aux diagnóstico
                      </Button>
                    </Link>
                  )}
                  {modules?.modInterconsulta && (
                    <Link href={`/ece/interconsult?recordId=${r.id}`}>
                      <Button variant="outline" size="sm">
                        <MessagesSquare className="mr-2 h-4 w-4" />
                        Interconsulta
                      </Button>
                    </Link>
                  )}
                  {modules?.modReferenciaTraslado && (
                    <Link href={`/ece/referral?recordId=${r.id}`}>
                      <Button variant="outline" size="sm">
                        <Shuffle className="mr-2 h-4 w-4" />
                        Referencia
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <EceRecordDocuments recordId={selectedRecordId} refreshToken={refreshToken} />
      </main>
    </div>
  );
}

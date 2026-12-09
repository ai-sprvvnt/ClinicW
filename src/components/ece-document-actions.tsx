'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

type LatestDocument = {
  id: string;
  version: number;
  estatusDocumento: string;
  bloqueadoEdicion: boolean;
  fechaHoraCreacion: string;
  fechaHoraCierre: string | null;
  hashIntegridad: string | null;
};

type Props = {
  recordId: string;
  documentType:
    | 'HISTORIA_CLINICA'
    | 'NOTA_EVOLUCION'
    | 'CONSENTIMIENTO_INFORMADO'
    | 'HOJA_ENFERMERIA'
    | 'AUX_DIAGNOSTICO'
    | 'INTERCONSULTA'
    | 'REFERENCIA_TRASLADO';
  refreshToken?: number;
};

export function EceDocumentActions({ recordId, documentType, refreshToken = 0 }: Props) {
  const { toast } = useToast();
  const [doc, setDoc] = useState<LatestDocument | null>(null);
  const [completedRequest, setCompletedRequest] = useState('');
  const requestKey = `${recordId}:${documentType}:${refreshToken}`;
  const isLoading = Boolean(recordId) && completedRequest !== requestKey;
  const [isActing, setIsActing] = useState(false);

  const loadLatest = useCallback(async () => {
    if (!recordId) return;
    try {
      const params = new URLSearchParams({ recordId, type: documentType });
      const res = await fetch(`/api/ece/documents/latest?${params.toString()}`, { credentials: 'include' });
      if (!res.ok) {
        setDoc(null);
        return;
      }
      const data = await res.json();
      setDoc(data.document || null);
    } finally {
      setCompletedRequest(requestKey);
    }
  }, [documentType, recordId, requestKey]);

  useEffect(() => {
    void loadLatest();
  }, [loadLatest, refreshToken]);

  const handleSign = async () => {
    if (!doc) return;
    setIsActing(true);
    try {
      const res = await fetch(`/api/ece/documents/${doc.id}/sign`, { method: 'POST', credentials: 'include' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo firmar.');
      }
      toast({ title: 'Listo', description: 'Documento firmado.' });
      await loadLatest();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error?.message || 'No se pudo firmar.' });
    } finally {
      setIsActing(false);
    }
  };

  const handleLock = async () => {
    if (!doc) return;
    setIsActing(true);
    try {
      const res = await fetch(`/api/ece/documents/${doc.id}/lock`, { method: 'POST', credentials: 'include' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo bloquear.');
      }
      toast({ title: 'Listo', description: 'Documento bloqueado.' });
      await loadLatest();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error?.message || 'No se pudo bloquear.' });
    } finally {
      setIsActing(false);
    }
  };

  const handleVersion = async () => {
    if (!doc) return;
    setIsActing(true);
    try {
      const res = await fetch(`/api/ece/documents/${doc.id}/version`, { method: 'POST', credentials: 'include' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo versionar.');
      }
      toast({ title: 'Listo', description: 'Nueva versión creada.' });
      await loadLatest();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error?.message || 'No se pudo versionar.' });
    } finally {
      setIsActing(false);
    }
  };

  const isSigned = doc?.estatusDocumento === 'FIRMADO';
  const canVersion = Boolean(doc && (isSigned || doc.bloqueadoEdicion));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-headline">Estado del documento</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {!recordId && <p className="text-muted-foreground">Selecciona un expediente para ver el estado.</p>}
        {recordId && isLoading && <p className="text-muted-foreground">Cargando estado...</p>}
        {recordId && !isLoading && !doc && <p className="text-muted-foreground">Aún no hay documentos registrados.</p>}
        {doc && (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded border px-2 py-1 text-xs">
                Estado: {doc.estatusDocumento}
              </span>
              <span className="rounded border px-2 py-1 text-xs">Versión: {doc.version}</span>
              <span className="rounded border px-2 py-1 text-xs">
                Bloqueado: {doc.bloqueadoEdicion ? 'Sí' : 'No'}
              </span>
            </div>
            <div className="text-xs text-muted-foreground">
              Creado: {new Date(doc.fechaHoraCreacion).toLocaleString()}
              {doc.fechaHoraCierre ? ` · Firmado: ${new Date(doc.fechaHoraCierre).toLocaleString()}` : ''}
            </div>
            {doc.hashIntegridad ? (
              <div className="text-xs text-muted-foreground">Hash: {doc.hashIntegridad.slice(0, 16)}…</div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={handleSign} disabled={isActing || !doc || isSigned}>
                Firmar
              </Button>
              <Button size="sm" variant="outline" onClick={handleLock} disabled={isActing || !doc || doc.bloqueadoEdicion || isSigned}>
                Bloquear edición
              </Button>
              <Button size="sm" variant="outline" onClick={handleVersion} disabled={isActing || !canVersion}>
                Nueva versión
              </Button>
            </div>
            {!canVersion && (
              <p className="text-xs text-muted-foreground">Firma o bloquea el documento para crear una nueva versión.</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

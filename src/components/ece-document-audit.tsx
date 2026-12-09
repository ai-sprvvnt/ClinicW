'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type AuditRow = {
  id: string;
  accion: string;
  fechaHora: string;
  detalle: Record<string, any> | null;
  user: { email: string } | null;
};

type LatestDocument = {
  id: string;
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

export function EceDocumentAudit({ recordId, documentType, refreshToken = 0 }: Props) {
  const [documentId, setDocumentId] = useState<string>('');
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [completedRequest, setCompletedRequest] = useState('');
  const requestKey = `${recordId}:${documentType}:${refreshToken}`;
  const isLoading = Boolean(recordId) && completedRequest !== requestKey;

  const loadAudit = useCallback(async () => {
    if (!recordId) return;
    try {
      const params = new URLSearchParams({ recordId, type: documentType });
      const latestRes = await fetch(`/api/ece/documents/latest?${params.toString()}`, { credentials: 'include' });
      if (!latestRes.ok) {
        setDocumentId('');
        setAudit([]);
        return;
      }
      const latest = (await latestRes.json()) as { document: LatestDocument | null };
      if (!latest.document?.id) {
        setDocumentId('');
        setAudit([]);
        return;
      }
      setDocumentId(latest.document.id);

      const auditRes = await fetch(`/api/ece/documents/${latest.document.id}/audit`, { credentials: 'include' });
      if (!auditRes.ok) {
        setAudit([]);
        return;
      }
      const data = await auditRes.json();
      setAudit(data.audit || []);
    } finally {
      setCompletedRequest(requestKey);
    }
  }, [documentType, recordId, requestKey]);

  useEffect(() => {
    void loadAudit();
  }, [loadAudit, refreshToken]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-headline">Auditoría</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {!recordId && <p className="text-muted-foreground">Selecciona un expediente para ver la auditoría.</p>}
        {recordId && isLoading && <p className="text-muted-foreground">Cargando auditoría...</p>}
        {recordId && !isLoading && !documentId && (
          <p className="text-muted-foreground">Aún no hay auditoría para este documento.</p>
        )}
        {audit.length > 0 && (
          <div className="space-y-2">
            {audit.map((item) => (
              <div key={item.id} className="rounded border px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{new Date(item.fechaHora).toLocaleString()}</span>
                  <span>{item.user?.email || 'Sistema'}</span>
                </div>
                <div className="text-sm font-medium">{item.accion}</div>
                {item.detalle ? (
                  <div className="text-xs text-muted-foreground">
                    {JSON.stringify(item.detalle)}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

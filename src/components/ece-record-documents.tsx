'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type DocumentRow = {
  id: string;
  tipoDocumento: string;
  tipoDocumentoLabel: string;
  version: number;
  estatusDocumento: string;
  bloqueadoEdicion: boolean;
  fechaHoraCreacion: string;
  fechaHoraCierre: string | null;
  elaboradoPor: { email: string } | null;
  firmadoPor: { email: string } | null;
};

type Props = {
  recordId: string;
  refreshToken?: number;
};

const TYPE_ROUTE: Record<string, string> = {
  HISTORIA_CLINICA: '/ece/history',
  NOTA_EVOLUCION: '/ece/evolution',
  CONSENTIMIENTO_INFORMADO: '/ece/consent',
  HOJA_ENFERMERIA: '/ece/nursing',
  AUX_DIAGNOSTICO: '/ece/diagnostic',
  INTERCONSULTA: '/ece/interconsult',
  REFERENCIA_TRASLADO: '/ece/referral',
};

const TYPE_OPTIONS = [
  { value: '', label: 'Todos los tipos' },
  { value: 'HISTORIA_CLINICA', label: 'Historia clínica' },
  { value: 'NOTA_EVOLUCION', label: 'Nota de evolución' },
  { value: 'CONSENTIMIENTO_INFORMADO', label: 'Consentimiento informado' },
  { value: 'HOJA_ENFERMERIA', label: 'Hoja de enfermería' },
  { value: 'AUX_DIAGNOSTICO', label: 'Auxiliar diagnóstico' },
  { value: 'INTERCONSULTA', label: 'Interconsulta' },
  { value: 'REFERENCIA_TRASLADO', label: 'Referencia / Traslado' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'Todos los estados' },
  { value: 'BORRADOR', label: 'Borrador' },
  { value: 'FIRMADO', label: 'Firmado' },
  { value: 'ANULADO', label: 'Anulado' },
  { value: 'VERSIONADO', label: 'Versionado' },
];

export function EceRecordDocuments({ recordId, refreshToken = 0 }: Props) {
  const [docs, setDocs] = useState<DocumentRow[]>([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [signerFilter, setSignerFilter] = useState('');
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');
  const [signedFrom, setSignedFrom] = useState('');
  const [signedTo, setSignedTo] = useState('');
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [limit, setLimit] = useState(20);
  const [completedRequest, setCompletedRequest] = useState('');
  const requestKey = [recordId, page, limit, typeFilter, statusFilter, authorFilter, createdFrom, createdTo, signerFilter, signedFrom, signedTo, refreshToken].join('|');
  const isLoading = Boolean(recordId) && completedRequest !== requestKey;

  const loadDocuments = useCallback(async () => {
    if (!recordId) return;
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (typeFilter) params.set('type', typeFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (authorFilter) params.set('author', authorFilter);
      if (createdFrom) params.set('createdFrom', createdFrom);
      if (createdTo) params.set('createdTo', createdTo);
      if (signerFilter) params.set('signer', signerFilter);
      if (signedFrom) params.set('signedFrom', signedFrom);
      if (signedTo) params.set('signedTo', signedTo);
      const res = await fetch(`/api/ece/records/${recordId}/documents?${params.toString()}`, {
        credentials: 'include',
      });
      if (!res.ok) {
        setDocs([]);
        setHasMore(false);
        return;
      }
      const data = await res.json();
      setDocs(data.documents || []);
      setHasMore(Boolean(data.hasMore));
    } finally {
      setCompletedRequest(requestKey);
    }
  }, [recordId, page, limit, typeFilter, statusFilter, authorFilter, createdFrom, createdTo, signerFilter, signedFrom, signedTo, requestKey]);

  const handleExport = () => {
    if (!docs.length) return;
    const header = [
      'Tipo',
      'Version',
      'Estado',
      'Bloqueado',
      'Fecha Creacion',
      'Fecha Firma',
      'Autor',
      'Firmante',
    ];
    const rows = docs.map((doc) => [
      doc.tipoDocumentoLabel,
      String(doc.version),
      doc.estatusDocumento,
      doc.bloqueadoEdicion ? 'SI' : 'NO',
      doc.fechaHoraCreacion,
      doc.fechaHoraCierre || '',
      doc.elaboradoPor?.email || '',
      doc.firmadoPor?.email || '',
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `documentos-expediente-${recordId}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments, refreshToken]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-headline">Documentos del expediente</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="grid gap-2 md:grid-cols-6">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Tipo</label>
            <select
              className="h-10 w-full rounded border bg-background px-3 text-sm"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(0);
              }}
              disabled={!recordId}
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Estado</label>
            <select
              className="h-10 w-full rounded border bg-background px-3 text-sm"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
              disabled={!recordId}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Autor (email)</label>
            <Input
              placeholder="correo@dominio"
              value={authorFilter}
              onChange={(e) => {
                setAuthorFilter(e.target.value);
                setPage(0);
              }}
              disabled={!recordId}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Firmante (email)</label>
            <Input
              placeholder="correo@dominio"
              value={signerFilter}
              onChange={(e) => {
                setSignerFilter(e.target.value);
                setPage(0);
              }}
              disabled={!recordId}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Creado desde</label>
            <Input
              type="date"
              value={createdFrom}
              onChange={(e) => {
                setCreatedFrom(e.target.value);
                setPage(0);
              }}
              disabled={!recordId}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Creado hasta</label>
            <Input
              type="date"
              value={createdTo}
              onChange={(e) => {
                setCreatedTo(e.target.value);
                setPage(0);
              }}
              disabled={!recordId}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Firmado desde</label>
            <Input
              type="date"
              value={signedFrom}
              onChange={(e) => {
                setSignedFrom(e.target.value);
                setPage(0);
              }}
              disabled={!recordId}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Firmado hasta</label>
            <Input
              type="date"
              value={signedTo}
              onChange={(e) => {
                setSignedTo(e.target.value);
                setPage(0);
              }}
              disabled={!recordId}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Límite</label>
            <Input
              type="number"
              min={5}
              max={100}
              value={limit}
              onChange={(e) => {
                const next = Math.min(Math.max(Number(e.target.value || 20), 5), 100);
                setLimit(next);
                setPage(0);
              }}
              disabled={!recordId}
            />
          </div>
          <div className="flex items-end">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => {
                setTypeFilter('');
                setStatusFilter('');
                setAuthorFilter('');
                setSignerFilter('');
                setCreatedFrom('');
                setCreatedTo('');
                setSignedFrom('');
                setSignedTo('');
                setPage(0);
              }}
              disabled={!recordId}
            >
              Limpiar filtros
            </Button>
          </div>
        </div>
        {!recordId && <p className="text-muted-foreground">Selecciona un expediente para ver documentos.</p>}
        {recordId && isLoading && <p className="text-muted-foreground">Cargando documentos...</p>}
        {recordId && !isLoading && docs.length === 0 && (
          <p className="text-muted-foreground">Aún no hay documentos registrados.</p>
        )}
        {docs.length > 0 && (
          <div className="space-y-2">
            {docs.map((doc) => {
              const route = TYPE_ROUTE[doc.tipoDocumento];
              return (
                <div key={doc.id} className="flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2">
                  <div>
                    <div className="font-medium">{doc.tipoDocumentoLabel}</div>
                    <div className="text-xs text-muted-foreground">
                      Versión {doc.version} · Estado {doc.estatusDocumento} · Bloqueado {doc.bloqueadoEdicion ? 'Sí' : 'No'}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Creado: {new Date(doc.fechaHoraCreacion).toLocaleString()}
                      {doc.fechaHoraCierre ? ` · Firmado: ${new Date(doc.fechaHoraCierre).toLocaleString()}` : ''}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Autor: {doc.elaboradoPor?.email || '—'} · Firmante: {doc.firmadoPor?.email || '—'}
                    </div>
                  </div>
                  {route ? (
                    <Link href={`${route}?recordId=${recordId}`}>
                      <Button size="sm" variant="outline">
                        Ir al documento
                      </Button>
                    </Link>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
        {recordId && docs.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>
                Anterior
              </Button>
              <span className="text-xs text-muted-foreground">Página {page + 1}</span>
              <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={!hasMore}>
                Siguiente
              </Button>
            </div>
            <Button variant="outline" size="sm" onClick={handleExport} disabled={!docs.length}>
              Exportar CSV
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

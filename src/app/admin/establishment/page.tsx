'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Building2, Loader2 } from 'lucide-react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useIsAdmin } from '@/hooks/use-is-admin';
import { useSessionUser } from '@/hooks/use-session-user';
import { useToast } from '@/hooks/use-toast';

type EstablishmentForm = {
  nombreEstablecimiento: string;
  clues: string;
  tipoEstablecimientoId: string;
  institucion: string;
  razonSocial: string;
  domicilio: string;
  telefono: string;
  estadoClave: string;
  municipioClave: string;
  localidadClave: string;
  modHistoriaClinica: boolean;
  modNotaEvolucion: boolean;
  modConsentimiento: boolean;
  modHojaEnfermeria: boolean;
  modAuxDiagnostico: boolean;
  modInterconsulta: boolean;
  modReferenciaTraslado: boolean;
  activo: boolean;
};

const emptyForm: EstablishmentForm = {
  nombreEstablecimiento: '',
  clues: '',
  tipoEstablecimientoId: '',
  institucion: '',
  razonSocial: '',
  domicilio: '',
  telefono: '',
  estadoClave: '14',
  municipioClave: '084',
  localidadClave: '',
  modHistoriaClinica: true,
  modNotaEvolucion: true,
  modConsentimiento: true,
  modHojaEnfermeria: true,
  modAuxDiagnostico: true,
  modInterconsulta: false,
  modReferenciaTraslado: false,
  activo: true,
};

export default function EstablishmentAdminPage() {
  const { isAdmin, isLoading: isAdminLoading } = useIsAdmin();
  const { user } = useSessionUser();
  const { toast } = useToast();
  const [form, setForm] = useState<EstablishmentForm>(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [entidades, setEntidades] = useState<{ clave: string; nombre: string }[]>([]);
  const [tiposEstablecimiento, setTiposEstablecimiento] = useState<{ clave: string; nombre: string }[]>([]);
  const [municipios, setMunicipios] = useState<{ claveMunicipio: string; nombre: string }[]>([]);
  const [localidades, setLocalidades] = useState<{ claveLocalidad: string; nombre: string }[]>([]);
  const [localidadQuery, setLocalidadQuery] = useState('');
  const [localidadPage, setLocalidadPage] = useState(0);
  const [localidadHasMore, setLocalidadHasMore] = useState(false);
  const [localidadSearch, setLocalidadSearch] = useState('');
  const [isMunicipiosLoading, setIsMunicipiosLoading] = useState(false);
  const [isLocalidadesLoading, setIsLocalidadesLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const canEdit = useMemo(() => user?.isSuperAdmin, [user?.isSuperAdmin]);
  const isReadOnly = !canEdit;

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const base = await fetch('/api/ece/catalogs/base', { credentials: 'include' });
        if (base.ok) {
          const data = await base.json();
          setEntidades(data.entidades || []);
        }
        const tiposRes = await fetch('/api/ece/catalogs/tipo-establecimiento', { credentials: 'include' });
        if (tiposRes.ok) {
          const data = await tiposRes.json();
          setTiposEstablecimiento(data.tipos || []);
        }
        const res = await fetch('/api/ece/establishment', { credentials: 'include' });
        if (!res.ok) return;
        const data = await res.json();
        const e = data.establishment;
        if (e) {
          setForm({
            nombreEstablecimiento: e.nombreEstablecimiento || '',
            clues: e.clues || '',
            tipoEstablecimientoId: e.tipoEstablecimientoId || '',
            institucion: e.institucion || '',
            razonSocial: e.razonSocial || '',
            domicilio: e.domicilio || '',
            telefono: e.telefono || '',
            estadoClave: e.estadoClave || '14',
            municipioClave: e.municipioClave || '084',
            localidadClave: e.localidadClave || '',
            modHistoriaClinica: e.modHistoriaClinica !== false,
            modNotaEvolucion: e.modNotaEvolucion !== false,
            modConsentimiento: e.modConsentimiento !== false,
            modHojaEnfermeria: e.modHojaEnfermeria !== false,
            modAuxDiagnostico: e.modAuxDiagnostico !== false,
            modInterconsulta: e.modInterconsulta === true,
            modReferenciaTraslado: e.modReferenciaTraslado === true,
            activo: e.activo !== false,
          });
        }
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, []);

  useEffect(() => {
    const loadMunicipios = async () => {
      if (!form.estadoClave || form.estadoClave.length !== 2) {
        setMunicipios([]);
        return;
      }
      setIsMunicipiosLoading(true);
      const res = await fetch(`/api/ece/catalogs/municipios?cve_ent=${form.estadoClave}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMunicipios(data.municipios || []);
      }
      setIsMunicipiosLoading(false);
    };
    void loadMunicipios();
  }, [form.estadoClave]);

  useEffect(() => {
    const handle = setTimeout(() => {
      setLocalidadSearch(localidadQuery.trim());
      setLocalidadPage(0);
    }, 300);
    return () => clearTimeout(handle);
  }, [localidadQuery]);

  useEffect(() => {
    const loadLocalidades = async () => {
      if (!form.estadoClave || !form.municipioClave) {
        setLocalidades([]);
        return;
      }
      setIsLocalidadesLoading(true);
      const params = new URLSearchParams({
        cve_ent: form.estadoClave,
        cve_mun: form.municipioClave,
        limit: '200',
        page: String(localidadPage),
      });
      if (localidadSearch) params.set('q', localidadSearch);
      const res = await fetch(`/api/ece/catalogs/localidades?${params.toString()}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setLocalidades((prev) => (localidadPage === 0 ? data.localidades || [] : [...prev, ...(data.localidades || [])]));
        setLocalidadHasMore(Boolean(data.hasMore));
      }
      setIsLocalidadesLoading(false);
    };
    void loadLocalidades();
  }, [form.estadoClave, form.municipioClave, localidadSearch, localidadPage]);


  const updateField = (key: keyof EstablishmentForm, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
    if (key === 'estadoClave') {
      setForm((prev) => ({ ...prev, municipioClave: '', localidadClave: '' }));
      setLocalidadQuery('');
      setLocalidadPage(0);
    }
    if (key === 'municipioClave') {
      setForm((prev) => ({ ...prev, localidadClave: '' }));
      setLocalidadQuery('');
      setLocalidadPage(0);
    }
  };

  const validateForm = () => {
    const next: Record<string, string> = {};
    if (!form.nombreEstablecimiento.trim()) next.nombreEstablecimiento = 'Nombre obligatorio.';
    if (!form.estadoClave || form.estadoClave.length !== 2) next.estadoClave = 'Estado inválido.';
    if (!form.municipioClave || form.municipioClave.length !== 3) next.municipioClave = 'Municipio inválido.';
    if (!form.localidadClave || form.localidadClave.length !== 4) next.localidadClave = 'Localidad inválida.';
    if (form.telefono && !/^\d{10}$/.test(form.telefono)) next.telefono = 'Teléfono debe tener 10 dígitos.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!canEdit) {
      toast({ variant: 'destructive', title: 'No autorizado', description: 'Solo super admin puede editar.' });
      return;
    }
    if (!validateForm()) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/ece/establishment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'No se pudo guardar.');
      }
      toast({ title: 'Listo', description: 'Establecimiento actualizado.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error?.message || 'No se pudo guardar.' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isAdminLoading || isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return <div className="p-8 text-center font-headline">No autorizado</div>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="container mx-auto p-6 space-y-8">
        <div className="flex items-center gap-4">
          <Link href="/admin">
            <Button variant="ghost" size="icon">
              <ArrowLeft />
            </Button>
          </Link>
          <div>
            <h2 className="text-3xl font-headline font-bold flex items-center gap-2">
              <Building2 className="h-6 w-6 text-primary" />
              Establecimiento
            </h2>
            <p className="text-muted-foreground text-sm">
              Captura los datos normativos del establecimiento.
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Datos generales</CardTitle>
            <CardDescription>Campos básicos para cumplimiento NOM.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Nombre del establecimiento *</label>
              <Input
                placeholder="Nombre del establecimiento *"
                value={form.nombreEstablecimiento}
                onChange={(e) => updateField('nombreEstablecimiento', e.target.value)}
                required
                disabled={isReadOnly}
              />
              {errors.nombreEstablecimiento && <p className="text-xs text-destructive">{errors.nombreEstablecimiento}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">CLUES</label>
              <Input
                placeholder="CLUES (opcional)"
                value={form.clues}
                onChange={(e) => updateField('clues', e.target.value)}
                disabled={isReadOnly}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Tipo de establecimiento</label>
              <Select
                value={form.tipoEstablecimientoId || 'NONE'}
                onValueChange={(value) => updateField('tipoEstablecimientoId', value === 'NONE' ? '' : value)}
                disabled={isReadOnly}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tipo de establecimiento (catálogo)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Sin seleccionar</SelectItem>
                  {tiposEstablecimiento.map((t) => (
                    <SelectItem key={t.clave} value={t.clave}>
                      {t.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Institución</label>
              <Input
                placeholder="Institución"
                value={form.institucion}
                onChange={(e) => updateField('institucion', e.target.value)}
                disabled={isReadOnly}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Razón social</label>
              <Input
                placeholder="Razón social"
                value={form.razonSocial}
                onChange={(e) => updateField('razonSocial', e.target.value)}
                disabled={isReadOnly}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Domicilio</label>
              <Textarea
                placeholder="Domicilio"
                value={form.domicilio}
                maxLength={150}
                rows={1}
                className="min-h-[42px] resize-none"
                onInput={(e) => {
                  const target = e.currentTarget;
                  target.style.height = 'auto';
                  target.style.height = `${target.scrollHeight}px`;
                }}
                onChange={(e) => updateField('domicilio', e.target.value)}
                disabled={isReadOnly}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Teléfono (10 dígitos)</label>
              <Input
                placeholder="Teléfono"
                value={form.telefono}
                inputMode="numeric"
                maxLength={10}
                onChange={(e) => updateField('telefono', e.target.value.replace(/\D/g, '').slice(0, 10))}
                disabled={isReadOnly}
              />
              {errors.telefono && <p className="text-xs text-destructive">{errors.telefono}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Entidad *</label>
              <Select value={form.estadoClave} onValueChange={(value) => updateField('estadoClave', value)} disabled={isReadOnly}>
                <SelectTrigger>
                  <SelectValue placeholder="Estado (clave)" />
                </SelectTrigger>
                <SelectContent>
                  {entidades.map((e) => (
                    <SelectItem key={e.clave} value={e.clave}>
                      {e.clave} - {e.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.estadoClave && <p className="text-xs text-destructive">{errors.estadoClave}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Municipio *</label>
              <Select value={form.municipioClave} onValueChange={(value) => updateField('municipioClave', value)} disabled={isReadOnly}>
                <SelectTrigger disabled={!form.estadoClave || isMunicipiosLoading || isReadOnly}>
                  <SelectValue placeholder={isMunicipiosLoading ? 'Cargando municipios...' : 'Municipio (clave)'} />
                </SelectTrigger>
                <SelectContent>
                  {municipios.map((m) => (
                    <SelectItem key={m.claveMunicipio} value={m.claveMunicipio}>
                      {m.claveMunicipio} - {m.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.municipioClave && <p className="text-xs text-destructive">{errors.municipioClave}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Buscar localidad</label>
              <Input
                placeholder="Buscar localidad (opcional)"
                value={localidadQuery}
                onChange={(e) => {
                  setLocalidadQuery(e.target.value);
                  setLocalidadPage(0);
                }}
                disabled={!form.estadoClave || !form.municipioClave || isReadOnly}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Localidad *</label>
              <Select value={form.localidadClave} onValueChange={(value) => updateField('localidadClave', value)} disabled={isReadOnly}>
                <SelectTrigger disabled={!form.estadoClave || !form.municipioClave || isLocalidadesLoading || isReadOnly}>
                  <SelectValue placeholder={isLocalidadesLoading ? 'Cargando localidades...' : 'Localidad (clave)'} />
                </SelectTrigger>
                <SelectContent>
                  {localidades.map((l) => (
                    <SelectItem key={l.claveLocalidad} value={l.claveLocalidad}>
                      {l.claveLocalidad} - {l.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground min-h-[18px]">
                {localidadSearch && !isLocalidadesLoading
                  ? `Resultados: ${localidades.length} (abre "Localidad" para ver la lista)`
                  : ''}
              </p>
              {errors.localidadClave && <p className="text-xs text-destructive">{errors.localidadClave}</p>}
              {isLocalidadesLoading && (
                <p className="text-xs text-muted-foreground">Cargando localidades...</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Más localidades</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setLocalidadPage((prev) => prev + 1)}
                disabled={isLocalidadesLoading || !localidadHasMore || isReadOnly}
              >
                {localidadHasMore ? 'Cargar más localidades' : 'Sin más localidades'}
              </Button>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <div className="grid w-full gap-4 md:grid-cols-2">
              <div className="rounded border p-3">
                <p className="text-sm font-medium">Clínico</p>
                <div className="mt-2 space-y-2 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.modHistoriaClinica}
                      onChange={(e) => updateField('modHistoriaClinica', e.target.checked)}
                      disabled={isReadOnly}
                    />
                    Historia clínica
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.modNotaEvolucion}
                      onChange={(e) => updateField('modNotaEvolucion', e.target.checked)}
                      disabled={isReadOnly}
                    />
                    Nota de evolución
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.modConsentimiento}
                      onChange={(e) => updateField('modConsentimiento', e.target.checked)}
                      disabled={isReadOnly}
                    />
                    Consentimiento informado
                  </label>
                </div>
              </div>

              <div className="rounded border p-3">
                <p className="text-sm font-medium">Enfermería</p>
                <div className="mt-2 space-y-2 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.modHojaEnfermeria}
                      onChange={(e) => updateField('modHojaEnfermeria', e.target.checked)}
                      disabled={isReadOnly}
                    />
                    Hoja de enfermería
                  </label>
                </div>
              </div>

              <div className="rounded border p-3">
                <p className="text-sm font-medium">Diagnóstico</p>
                <div className="mt-2 space-y-2 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.modAuxDiagnostico}
                      onChange={(e) => updateField('modAuxDiagnostico', e.target.checked)}
                      disabled={isReadOnly}
                    />
                    Auxiliares de diagnóstico
                  </label>
                </div>
              </div>

              <div className="rounded border p-3">
                <p className="text-sm font-medium">Referencias</p>
                <div className="mt-2 space-y-2 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.modInterconsulta}
                      onChange={(e) => updateField('modInterconsulta', e.target.checked)}
                      disabled={isReadOnly}
                    />
                    Interconsulta
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.modReferenciaTraslado}
                      onChange={(e) => updateField('modReferenciaTraslado', e.target.checked)}
                      disabled={isReadOnly}
                    />
                    Referencia / Traslado
                  </label>
                </div>
              </div>
            </div>
            {!canEdit && (
              <p className="text-xs text-muted-foreground text-center">Solo super admin puede editar esta pantalla.</p>
            )}
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={handleSave}
              disabled={isSaving || isReadOnly}
            >
              {isSaving ? 'Guardando...' : 'Guardar establecimiento'}
            </Button>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}

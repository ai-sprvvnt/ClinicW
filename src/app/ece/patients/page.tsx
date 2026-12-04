'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, UserPlus } from 'lucide-react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

type PatientForm = {
  curp: string;
  primerApellido: string;
  segundoApellido: string;
  nombre: string;
  fechaNacimiento: string;
  edonac: string;
  sexo: string;
  nacionalidad: string;
  folioInterno: string;
  edoResidencia: string;
  munResidencia: string;
  locResidencia: string;
  domicilio: string;
  telefono: string;
  correo: string;
};

const emptyForm: PatientForm = {
  curp: '',
  primerApellido: '',
  segundoApellido: '',
  nombre: '',
  fechaNacimiento: '',
  edonac: '',
  sexo: '',
  nacionalidad: 'MEX',
  folioInterno: '',
  edoResidencia: '',
  munResidencia: '',
  locResidencia: '',
  domicilio: '',
  telefono: '',
  correo: '',
};

type PatientRow = {
  id: string;
  curp: string;
  primerApellido: string;
  segundoApellido: string | null;
  nombre: string;
  folioInterno: string;
  correo: string | null;
  createdAt: string;
};

export default function EcePatientsPage() {
  const { toast } = useToast();
  const [form, setForm] = useState<PatientForm>(emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [sexos, setSexos] = useState<{ clave: string; nombre: string }[]>([]);
  const [nacionalidades, setNacionalidades] = useState<{ clave: string; nombre: string }[]>([]);
  const [entidades, setEntidades] = useState<{ clave: string; nombre: string }[]>([]);
  const [municipios, setMunicipios] = useState<{ claveMunicipio: string; nombre: string }[]>([]);
  const [localidades, setLocalidades] = useState<{ claveLocalidad: string; nombre: string }[]>([]);
  const [localidadQuery, setLocalidadQuery] = useState('');
  const [localidadSearch, setLocalidadSearch] = useState('');
  const [localidadPage, setLocalidadPage] = useState(0);
  const [localidadHasMore, setLocalidadHasMore] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isMunicipiosLoading, setIsMunicipiosLoading] = useState(false);
  const [isLocalidadesLoading, setIsLocalidadesLoading] = useState(false);

  const displayName = useMemo(() => {
    const parts = [form.nombre, form.primerApellido, form.segundoApellido].filter(Boolean);
    return parts.join(' ').trim();
  }, [form.nombre, form.primerApellido, form.segundoApellido]);

  const loadPatients = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/ece/patients?limit=5', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      setPatients(data.patients || []);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadBase = async () => {
      const res = await fetch('/api/ece/catalogs/base', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      setSexos(data.sexos || []);
      setNacionalidades(data.nacionalidades || []);
      setEntidades(data.entidades || []);
    };
    void loadBase();
    void loadPatients();
  }, []);

  useEffect(() => {
    const loadDefaults = async () => {
      const res = await fetch('/api/ece/establishment', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      const e = data.establishment;
      if (!e) return;
      setForm((prev) => ({
        ...prev,
        edoResidencia: prev.edoResidencia || e.estadoClave || '14',
        munResidencia: prev.munResidencia || e.municipioClave || '084',
      }));
    };
    void loadDefaults();
  }, []);

  useEffect(() => {
    const loadMunicipios = async () => {
      if (!form.edoResidencia || form.edoResidencia.length !== 2) {
        setMunicipios([]);
        return;
      }
      setIsMunicipiosLoading(true);
      const res = await fetch(`/api/ece/catalogs/municipios?cve_ent=${form.edoResidencia}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMunicipios(data.municipios || []);
      }
      setIsMunicipiosLoading(false);
    };
    void loadMunicipios();
  }, [form.edoResidencia]);

  useEffect(() => {
    const handle = setTimeout(() => {
      setLocalidadSearch(localidadQuery.trim());
      setLocalidadPage(0);
    }, 300);
    return () => clearTimeout(handle);
  }, [localidadQuery]);

  useEffect(() => {
    const loadLocalidades = async () => {
      if (!form.edoResidencia || !form.munResidencia) {
        setLocalidades([]);
        return;
      }
      setIsLocalidadesLoading(true);
      const params = new URLSearchParams({
        cve_ent: form.edoResidencia,
        cve_mun: form.munResidencia,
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
  }, [form.edoResidencia, form.munResidencia, localidadSearch, localidadPage]);

  const updateField = (key: keyof PatientForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
    if (key === 'edoResidencia') {
      setForm((prev) => ({ ...prev, munResidencia: '', locResidencia: '' }));
      setLocalidadQuery('');
      setLocalidadPage(0);
    }
    if (key === 'munResidencia') {
      setForm((prev) => ({ ...prev, locResidencia: '' }));
      setLocalidadQuery('');
      setLocalidadPage(0);
    }
  };

  const validateForm = () => {
    const next: Record<string, string> = {};
    const curp = form.curp.trim().toUpperCase();
    const curpRegex =
      /^[A-Z][AEIOUX][A-Z]{2}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[HM](AS|BC|BS|CC|CL|CM|CS|CH|DF|DG|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QT|QR|SP|SL|SR|TC|TS|TL|VZ|YN|ZS|NE)[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d$/;
    if (curp.length !== 18) next.curp = 'CURP debe tener 18 caracteres.';
    else if (!curpRegex.test(curp)) next.curp = 'CURP con formato inválido.';
    // folioInterno se autogenera en backend
    if (!form.primerApellido.trim()) next.primerApellido = 'Primer apellido obligatorio.';
    if (!form.nombre.trim()) next.nombre = 'Nombre obligatorio.';
    if (!form.fechaNacimiento) next.fechaNacimiento = 'Fecha de nacimiento obligatoria.';
    if (form.edonac.length !== 2) next.edonac = 'Entidad de nacimiento inválida.';
    if (form.sexo.length !== 1) next.sexo = 'Sexo inválido.';
    if (!form.nacionalidad) next.nacionalidad = 'Nacionalidad obligatoria.';
    if (form.edoResidencia.length !== 2) next.edoResidencia = 'Entidad residencia inválida.';
    if (form.munResidencia.length !== 3) next.munResidencia = 'Municipio residencia inválido.';
    if (form.locResidencia.length !== 4) next.locResidencia = 'Localidad residencia inválida.';
    if (form.telefono && !/^\d{10}$/.test(form.telefono)) next.telefono = 'Teléfono debe tener 10 dígitos.';
    if (form.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo)) next.correo = 'Correo inválido.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSaving(true);
    try {
      const curp = form.curp.trim().toUpperCase();
      const res = await fetch('/api/ece/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ...form, curp }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const message = err?.detail ? `${err.message} (${err.detail})` : err.message;
        throw new Error(message || 'No se pudo guardar.');
      }
      toast({ title: 'Listo', description: 'Paciente creado.' });
      setForm(emptyForm);
      setLocalidadQuery('');
      await loadPatients();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error?.message || 'No se pudo guardar.' });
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
          <Link href="/admin">
            <Button variant="ghost" size="icon">
              <ArrowLeft />
            </Button>
          </Link>
          <div>
            <h2 className="text-3xl font-headline font-bold flex items-center gap-2">
              <UserPlus className="h-6 w-6 text-primary" />
              Pacientes
            </h2>
            <p className="text-muted-foreground text-sm">Alta rápida de pacientes (NOM).</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Nuevo paciente</CardTitle>
            <CardDescription>Captura los datos mínimos obligatorios.</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">CURP</label>
                <Input
                  placeholder="CURP *"
                  value={form.curp}
                  maxLength={18}
                  onChange={(e) => updateField('curp', e.target.value.toUpperCase().slice(0, 18))}
                />
                {errors.curp && <p className="text-xs text-destructive">{errors.curp}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Folio interno (se genera automáticamente)</label>
                <Input
                  placeholder="Se asignará al guardar"
                  value={form.folioInterno}
                  disabled
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Primer apellido</label>
                <Input
                  placeholder="Primer apellido *"
                  value={form.primerApellido}
                  onChange={(e) => updateField('primerApellido', e.target.value)}
                />
                {errors.primerApellido && <p className="text-xs text-destructive">{errors.primerApellido}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Segundo apellido</label>
                <Input
                  placeholder="Segundo apellido"
                  value={form.segundoApellido}
                  onChange={(e) => updateField('segundoApellido', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Nombre(s)</label>
                <Input placeholder="Nombre(s) *" value={form.nombre} onChange={(e) => updateField('nombre', e.target.value)} />
                {errors.nombre && <p className="text-xs text-destructive">{errors.nombre}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Fecha de nacimiento</label>
                <Input
                  type="date"
                  placeholder="Fecha de nacimiento *"
                  value={form.fechaNacimiento}
                  onChange={(e) => updateField('fechaNacimiento', e.target.value)}
                />
                {errors.fechaNacimiento && <p className="text-xs text-destructive">{errors.fechaNacimiento}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Entidad nacimiento</label>
                <Select value={form.edonac} onValueChange={(value) => updateField('edonac', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Entidad nacimiento *" />
                  </SelectTrigger>
                  <SelectContent>
                    {entidades.map((e) => (
                      <SelectItem key={e.clave} value={e.clave}>
                        {e.clave} - {e.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.edonac && <p className="text-xs text-destructive">{errors.edonac}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Sexo</label>
                <Select value={form.sexo} onValueChange={(value) => updateField('sexo', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sexo *" />
                  </SelectTrigger>
                  <SelectContent>
                    {sexos.map((s) => (
                      <SelectItem key={s.clave} value={s.clave}>
                        {s.clave} - {s.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.sexo && <p className="text-xs text-destructive">{errors.sexo}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Nacionalidad</label>
                <Select value={form.nacionalidad} onValueChange={(value) => updateField('nacionalidad', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Nacionalidad *" />
                  </SelectTrigger>
                  <SelectContent>
                    {nacionalidades.map((n) => (
                      <SelectItem key={n.clave} value={n.clave}>
                        {n.clave} - {n.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.nacionalidad && <p className="text-xs text-destructive">{errors.nacionalidad}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Entidad residencia</label>
                <Select value={form.edoResidencia} onValueChange={(value) => updateField('edoResidencia', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Entidad residencia *" />
                  </SelectTrigger>
                  <SelectContent>
                    {entidades.map((e) => (
                      <SelectItem key={e.clave} value={e.clave}>
                        {e.clave} - {e.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.edoResidencia && <p className="text-xs text-destructive">{errors.edoResidencia}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Municipio residencia</label>
                <Select value={form.munResidencia} onValueChange={(value) => updateField('munResidencia', value)}>
                  <SelectTrigger disabled={!form.edoResidencia || isMunicipiosLoading}>
                    <SelectValue placeholder={isMunicipiosLoading ? 'Cargando municipios...' : 'Municipio residencia *'} />
                  </SelectTrigger>
                  <SelectContent>
                    {municipios.map((m) => (
                      <SelectItem key={m.claveMunicipio} value={m.claveMunicipio}>
                        {m.claveMunicipio} - {m.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.munResidencia && <p className="text-xs text-destructive">{errors.munResidencia}</p>}
                {isMunicipiosLoading && <p className="text-xs text-muted-foreground">Cargando municipios...</p>}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Buscar localidad</label>
                <Input
                  placeholder="Buscar localidad (opcional)"
                  value={localidadQuery}
                  onChange={(e) => {
                    setLocalidadQuery(e.target.value);
                  }}
                  disabled={!form.edoResidencia || !form.munResidencia}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Localidad residencia</label>
                <Select value={form.locResidencia} onValueChange={(value) => updateField('locResidencia', value)}>
                  <SelectTrigger disabled={!form.edoResidencia || !form.munResidencia || isLocalidadesLoading}>
                    <SelectValue
                      placeholder={
                        isLocalidadesLoading ? 'Cargando localidades...' : 'Localidad residencia *'
                      }
                    />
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
                {errors.locResidencia && <p className="text-xs text-destructive">{errors.locResidencia}</p>}
                {isLocalidadesLoading && <p className="text-xs text-muted-foreground">Cargando localidades...</p>}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Más localidades</label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setLocalidadPage((prev) => prev + 1)}
                  disabled={isLocalidadesLoading || !localidadHasMore}
                >
                  {localidadHasMore ? 'Cargar más localidades' : 'Sin más localidades'}
                </Button>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Domicilio</label>
                <Input placeholder="Domicilio" value={form.domicilio} onChange={(e) => updateField('domicilio', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Teléfono (10 dígitos)</label>
                <Input
                  placeholder="Teléfono"
                  value={form.telefono}
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(e) => updateField('telefono', e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
                {errors.telefono && <p className="text-xs text-destructive">{errors.telefono}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Correo</label>
                <Input
                  placeholder="Correo"
                  value={form.correo}
                  onChange={(e) => updateField('correo', e.target.value)}
                />
                {errors.correo && <p className="text-xs text-destructive">{errors.correo}</p>}
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Nombre completo: {displayName || '—'}</p>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Guardando...' : 'Crear paciente'}
              </Button>
            </CardFooter>
          </form>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-xl font-headline">Pacientes recientes</CardTitle>
            <Link href="/ece/patients/consulta">
              <Button variant="outline" size="sm">Consultar pacientes</Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {patients.length === 0 && <p className="text-muted-foreground">Sin pacientes.</p>}
            {patients.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded border px-3 py-2">
                <div>
                  <p className="font-medium">
                    {p.nombre} {p.primerApellido} {p.segundoApellido || ''}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Folio: {p.folioInterno || '—'}
                  </p>
                </div>
                <Link href={`/ece/records?patientId=${p.id}`}>
                  <Button variant="outline" size="sm">
                    Ver expedientes
                  </Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

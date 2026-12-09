'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, Search } from 'lucide-react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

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


type PatientFilters = {
  sexo: string;
  entidad: string;
  municipio: string;
  localidad: string;
  activo: string;
  createdFrom: string;
  createdTo: string;
  nacimientoFrom: string;
  nacimientoTo: string;
};

export default function PatientsConsultaPage() {
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [sexo, setSexo] = useState('');
  const [entidad, setEntidad] = useState('');
  const [municipio, setMunicipio] = useState('');
  const [localidad, setLocalidad] = useState('');
  const [activo, setActivo] = useState('true');
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');
  const [nacimientoFrom, setNacimientoFrom] = useState('');
  const [nacimientoTo, setNacimientoTo] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [sexos, setSexos] = useState<{ clave: string; nombre: string }[]>([]);
  const [entidades, setEntidades] = useState<{ clave: string; nombre: string }[]>([]);
  const [municipios, setMunicipios] = useState<{ claveMunicipio: string; nombre: string }[]>([]);
  const [localidades, setLocalidades] = useState<{ claveLocalidad: string; nombre: string }[]>([]);
  const [isMunicipiosLoading, setIsMunicipiosLoading] = useState(false);
  const [isLocalidadesLoading, setIsLocalidadesLoading] = useState(false);

  const fetchPatients = useCallback(async (q: string, overrides: Partial<PatientFilters> = {}) => {
    const filters = {
      sexo,
      entidad,
      municipio,
      localidad,
      activo,
      createdFrom,
      createdTo,
      nacimientoFrom,
      nacimientoTo,
      ...overrides,
    };
    const params = new URLSearchParams({ limit: '50' });
    if (q.trim()) params.set('q', q.trim());
    if (filters.sexo) params.set('sexo', filters.sexo);
    if (filters.entidad) params.set('edoResidencia', filters.entidad);
    if (filters.municipio) params.set('munResidencia', filters.municipio);
    if (filters.localidad) params.set('locResidencia', filters.localidad);
    if (filters.activo) params.set('activo', filters.activo);
    if (filters.createdFrom) params.set('createdFrom', filters.createdFrom);
    if (filters.createdTo) params.set('createdTo', filters.createdTo);
    if (filters.nacimientoFrom) params.set('nacimientoFrom', filters.nacimientoFrom);
    if (filters.nacimientoTo) params.set('nacimientoTo', filters.nacimientoTo);
    const res = await fetch(`/api/ece/patients?${params.toString()}`, { credentials: 'include' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'No se pudo cargar.');
    }
    const data = await res.json();
    return data.patients || [];
  }, [sexo, entidad, municipio, localidad, activo, createdFrom, createdTo, nacimientoFrom, nacimientoTo]);

  useEffect(() => {
    let cancelled = false;
    fetchPatients('')
      .then((data) => {
        if (!cancelled) setPatients(data);
      })
      .catch((error: any) => {
        if (!cancelled) toast({ variant: 'destructive', title: 'Error', description: error?.message || 'No se pudo cargar.' });
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => { cancelled = true; };
  }, [fetchPatients, toast]);

  useEffect(() => {
    const loadBase = async () => {
      const res = await fetch('/api/ece/catalogs/base', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      setSexos(data.sexos || []);
      setEntidades(data.entidades || []);
    };
    void loadBase();
  }, []);

  useEffect(() => {
    const loadMunicipios = async () => {
      if (!entidad || entidad.length !== 2) {
        setMunicipios([]);
        setMunicipio('');
        return;
      }
      setIsMunicipiosLoading(true);
      const res = await fetch(`/api/ece/catalogs/municipios?cve_ent=${entidad}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMunicipios(data.municipios || []);
      }
      setIsMunicipiosLoading(false);
    };
    void loadMunicipios();
  }, [entidad]);

  useEffect(() => {
    const loadLocalidades = async () => {
      if (!entidad || !municipio) {
        setLocalidades([]);
        setLocalidad('');
        return;
      }
      setIsLocalidadesLoading(true);
      const params = new URLSearchParams({
        cve_ent: entidad,
        cve_mun: municipio,
        limit: '200',
        page: '0',
      });
      const res = await fetch(`/api/ece/catalogs/localidades?${params.toString()}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setLocalidades(data.localidades || []);
      }
      setIsLocalidadesLoading(false);
    };
    void loadLocalidades();
  }, [entidad, municipio]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    try {
      const data = await fetchPatients(query);
      setPatients(data);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error?.message || 'No se pudo buscar.' });
    } finally {
      setIsSearching(false);
    }
  };
  const handleReset = async () => {
    setQuery('');
    setSexo('');
    setEntidad('');
    setMunicipio('');
    setLocalidad('');
    setActivo('true');
    setCreatedFrom('');
    setCreatedTo('');
    setNacimientoFrom('');
    setNacimientoTo('');
    setIsSearching(true);
    try {
      const data = await fetchPatients('', {
        sexo: '',
        entidad: '',
        municipio: '',
        localidad: '',
        activo: 'true',
        createdFrom: '',
        createdTo: '',
        nacimientoFrom: '',
        nacimientoTo: '',
      });
      setPatients(data);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error?.message || 'No se pudo limpiar.' });
    } finally {
      setIsSearching(false);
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
      <main className="container mx-auto p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/ece/patients">
            <Button variant="ghost" size="icon">
              <ArrowLeft />
            </Button>
          </Link>
          <div>
            <h2 className="text-3xl font-headline font-bold flex items-center gap-2">
              <Search className="h-6 w-6 text-primary" />
              Consulta de pacientes
            </h2>
            <p className="text-muted-foreground text-sm">Busca por nombre, CURP, folio interno o correo.</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Buscar pacientes</CardTitle>
            <CardDescription>Se muestran hasta 50 resultados.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-end">
                <div className="flex-1 space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Búsqueda</label>
                  <Input
                    placeholder="Nombre, CURP, folio o correo"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button type="submit" disabled={isSearching}>
                    {isSearching ? 'Buscando...' : 'Buscar'}
                  </Button>
                  <Button type="button" variant="outline" onClick={handleReset} disabled={isSearching}>
                    Limpiar filtros
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Sexo</label>
                  <select
                    className="h-10 w-full rounded border bg-background px-3 text-sm"
                    value={sexo}
                    onChange={(e) => setSexo(e.target.value)}
                  >
                    <option value="">Todos</option>
                    {sexos.map((s) => (
                      <option key={s.clave} value={s.clave}>
                        {s.clave} - {s.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Entidad residencia</label>
                  <select
                    className="h-10 w-full rounded border bg-background px-3 text-sm"
                    value={entidad}
                    onChange={(e) => setEntidad(e.target.value)}
                  >
                    <option value="">Todas</option>
                    {entidades.map((e) => (
                      <option key={e.clave} value={e.clave}>
                        {e.clave} - {e.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Municipio residencia</label>
                  <select
                    className="h-10 w-full rounded border bg-background px-3 text-sm"
                    value={municipio}
                    onChange={(e) => setMunicipio(e.target.value)}
                    disabled={!entidad || isMunicipiosLoading}
                  >
                    <option value="">{entidad ? 'Todos' : 'Selecciona entidad'}</option>
                    {municipios.map((m) => (
                      <option key={m.claveMunicipio} value={m.claveMunicipio}>
                        {m.claveMunicipio} - {m.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Localidad residencia</label>
                  <select
                    className="h-10 w-full rounded border bg-background px-3 text-sm"
                    value={localidad}
                    onChange={(e) => setLocalidad(e.target.value)}
                    disabled={!municipio || isLocalidadesLoading}
                  >
                    <option value="">{municipio ? 'Todas' : 'Selecciona municipio'}</option>
                    {localidades.map((l) => (
                      <option key={l.claveLocalidad} value={l.claveLocalidad}>
                        {l.claveLocalidad} - {l.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Estado</label>
                  <select
                    className="h-10 w-full rounded border bg-background px-3 text-sm"
                    value={activo}
                    onChange={(e) => setActivo(e.target.value)}
                  >
                    <option value="">Todos</option>
                    <option value="true">Activos</option>
                    <option value="false">Inactivos</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Registro desde</label>
                  <Input type="date" value={createdFrom} onChange={(e) => setCreatedFrom(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Registro hasta</label>
                  <Input type="date" value={createdTo} onChange={(e) => setCreatedTo(e.target.value)} />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Nacimiento desde</label>
                  <Input type="date" value={nacimientoFrom} onChange={(e) => setNacimientoFrom(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Nacimiento hasta</label>
                  <Input type="date" value={nacimientoTo} onChange={(e) => setNacimientoTo(e.target.value)} />
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-headline">Resultados</CardTitle>
            <CardDescription>{patients.length} paciente(s)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {patients.length === 0 && <p className="text-muted-foreground">Sin resultados.</p>}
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

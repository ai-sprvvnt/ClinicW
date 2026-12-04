# Decisiones y alcance

Confirmadas por el usuario: CW-DEP-01 gestión de espacios; CW-DEP-02 colaboradores; CW-DEP-03 orientar operación a mudanza; CW-M01-MJ01 plano interactivo como mejora pendiente. Todos los datos históricos son ficticios. Preservar originales y no implementar sin autorización.

Propuestas pendientes: espacios configurables (consultorios, oficinas, aulas, talleres); colaborador como concepto más amplio que Doctor; ECE preservado y desactivado para MVP; indicadores operativos y despliegue modular. No se autoriza renombrar tablas ni migrar datos por estas propuestas.

CW-M01-MJ01: plano real, estados disponible/ocupado/reservado/no disponible, selección y consulta, reservas desde plano y permisos; SVG e identificador estable como propuesta de diseño. P2, no bloquea MVP. No construir aún.

ECE histórico: diseño documental con versiones, firmas, auditoría y detalle por tipo; referencias NOM-004 y NOM-024 históricas, sujetas a revisión de vigencia y aplicabilidad. Interoperabilidad real, RENAPO, firma avanzada y hospitalización avanzada fuera del MVP histórico.

## Decisiones vigentes incorporadas en CW-R1-GIT-C1-R1

### CW-CFG-MJ03 — identidad institucional configurable

**Requerimiento confirmado:** el nombre visible de la aplicación debe ser configurable; CIDINCA debe poder mostrar CIDINCA en lugar de ClinicWise; otras instituciones deben poder definir su identidad sin modificar código.

**Propuestas técnicas no aprobadas:** aprovechar Branding; una fuente centralizada y persistente; configurar logotipo, favicon, colores, títulos y reportes; prioridad propuesta P1 antes de producción. ClinicWise puede conservarse como nombre técnico interno. No se adopta multiinstitución desde una instancia ni se implementa aquí.

### CW-SEC-01 — modernización tecnológica y seguridad de dependencias

Requerimiento confirmado; prioridad P0 propuesta, ubicada tras validar el baseline Git local y antes de M01/M02. La reconciliación con GitHub no es dependencia para comenzar. Subetapas: 01A inventario/auditoría; 01B diseño de versiones objetivo; 01C actualización por grupos; 01D regresión; 01E auditoría de cierre/documentación. No se fijan versiones ni se actualizan dependencias en C1-R1.
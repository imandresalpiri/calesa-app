// Pantalla del área `proyectos` de `repuestos`: el formulario «Nuevo proyecto» de `/repuestos`. Sólo lo importa la composición que `src/app` pide con `diferido()` al
// abrirlo (`src/app/(app)/repuestos/nuevo-proyecto-abierto.tsx`): el listado no paga en frío el formulario, las listas ni supabase-js.
export { DrawerDeNuevoProyecto } from '../features/proyectos/components/drawer-de-nuevo-proyecto'
export type { FuentesDelAlta } from '../features/proyectos/hooks/use-elegidos-del-alta'
export type { LectorDelLeadDelVehiculo } from '../features/proyectos/hooks/use-cliente-del-vehiculo'
export type { LeadDeLaUrl } from '../features/proyectos/hooks/use-lead-del-alta'
export type {
  LeadElegible,
  LeadsParaElegir,
  VehiculoElegible,
  VehiculosParaElegir,
} from '../entities/proyectos/elegibles'
export type { DondePuedeDestrabar } from '../entities/proyectos/errores'
export type { PestanaDelAlta } from '../entities/proyectos/pestana-del-alta'
export { CLAVE_DE_LEAD_DEL_PROYECTO } from '../entities/proyectos/paneles'

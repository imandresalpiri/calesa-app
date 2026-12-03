// Pantalla: lo de `vehiculos` en «Nuevo proyecto» de `/repuestos` (lo compone `app/`: `repuestos` no importa `vehiculos`): la lista para elegir el vehículo y
// su lead por defecto. Sólo `src/app` importa este archivo (`.claude/rules/modulos.md`), desde la composición que se pide con `diferido()` al abrir el formulario.
export {
  vehiculoParaElegir,
  vehiculosParaElegir,
} from '../features/para-elegir/hooks/leer-para-elegir'
export { leerLeadVinculado } from '../features/vinculo/hooks/leer-lead-vinculado'
export type { VehiculoParaElegir } from '../entities/para-elegir'
export type { LeadVinculado } from '../entities/vinculo'

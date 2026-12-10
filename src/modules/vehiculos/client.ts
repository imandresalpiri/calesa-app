// La entrada de CLIENTE del módulo `vehiculos`: lo que puede importar un Client Component de
// `app/` o de otro módulo (`@/modules/vehiculos/client`). Sólo componentes de cliente (o puros) y
// tipos de `entities/`. Nada de servidor: para eso está `index.ts`.
export { BadgeDeSituacion } from './features/listado/components/badge-de-situacion'
// La foto de un vehículo en una fila (la bandeja del día de logística): su hueco 4:3 con o sin portada.
export { Miniatura } from './features/listado/components/miniatura'
export {
  esquemaDeSituacion,
  etiquetaDeSituacion,
  SITUACIONES,
  type Situacion,
} from './entities/situacion'
export type { Vehiculo } from './entities/vehiculo'
// La importación total de `/datos` (9.06-4): valida cada fila con el mismo esquema del formulario y de la acción del alta.
export { validarVehiculo, type DatosDeVehiculo, type Fuentes } from './entities/esquema'
export { camposComunes, type CampoComun, type ClaveComun, type TipoComun } from './entities/comunes'
export { camposActivos, type CampoDeVehiculo, type CategoriaDeVehiculo } from './entities/campo'
export { claveDeAtributo } from './entities/formulario'
export { useNoGanada } from './features/situacion/hooks/use-no-ganada'
// «Actualizar datos del vehículo» como ícono (junto al botón de compartir una cotización): consulta a apibara con su toque y avisa para volver a
// leer. Diferido: su consulta trae supabase-js y `logistica` importa este barril.
export { ActualizarDatosEnElLugarDiferido as ActualizarDatosEnElLugar } from './features/subasta/components/diferidos'
export type { EntradaDelRefresco } from './features/subasta/hooks/use-refresco-en-el-lugar'

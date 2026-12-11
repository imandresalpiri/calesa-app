// La API de cliente de el área `transporte` de `logistica`: las acciones de un embarque, un contenedor y lo que va en ellos (cada una pide su permiso en el servidor) y los
// nombres del estado. Sale por el `client.ts` de la raíz.
export { crearEmbarque } from '../../features/transporte/actions/crear-embarque'
export { guardarEmbarque } from '../../features/transporte/actions/guardar-embarque'
export { crearContenedor } from '../../features/transporte/actions/crear-contenedor'
export { guardarContenedor } from '../../features/transporte/actions/guardar-contenedor'
export { asignarUnidades } from '../../features/transporte/actions/asignar-unidades'
export { quitarUnidades } from '../../features/transporte/actions/quitar-unidades'
export { ponerElVehiculoEnTransporte } from '../../features/transporte/actions/poner-el-vehiculo-en-transporte'
// El transporte de un ítem de repuesto, desde la tabla de su proyecto (lo compone `src/app`): guardarlo, marcar que viaja con su vehículo y los contenedores que se le ofrecen.
export { guardarTransporteDelItem } from '../../features/transporte/actions/guardar-transporte-del-item'
export { seguirAlVehiculo } from '../../features/transporte/actions/seguir-al-vehiculo'
export type {
  EntradaGuardarTransporteDelItem,
  EntradaSeguirAlVehiculo,
} from '../../features/transporte/schemas/transporte-del-item'
export type { SeguimientoDelVehiculo } from '../../entities/transporte/repositorio-de-transporte'
export { leerContenedoresParaElItem } from '../../infra/transporte/para-elegir.client'
export {
  SIN_PERMISO_PARA_EL_TRANSPORTE_DEL_ITEM,
  type ContenedorParaElItem,
  type ContenedoresParaElItem,
} from '../../entities/transporte/transporte-del-item'
export type {
  EntradaAsignarUnidades,
  EntradaPonerElVehiculoEnTransporte,
  EntradaQuitarUnidades,
} from '../../features/transporte/schemas/asignacion'
export type {
  EntradaCrearContenedor,
  EntradaGuardarContenedor,
} from '../../features/transporte/schemas/contenedor'
export type {
  EntradaCrearEmbarque,
  EntradaGuardarEmbarque,
} from '../../features/transporte/schemas/embarque'
export {
  TEXTO_DEL_ESTADO,
  type EstadoDelContenedor,
  type EstadoDelEmbarque,
} from '../../entities/transporte/estado'
export type {
  EntidadGuardada,
  LoteAplicado,
} from '../../entities/transporte/repositorio-de-embarques'

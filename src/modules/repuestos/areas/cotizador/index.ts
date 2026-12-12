// La API de servidor del área `cotizador` de `repuestos`: la configuración del cotizador para Repuestos › Configuración (8.12-2) y las cotizaciones
// de un proyecto para su pestaña y su hoja (8.12-3), con la ayuda al cotizar. Sale por el `index.ts` de la raíz.
export { leerConfiguracionDelCotizador } from '../../infra/cotizador/configuracion'
export { leerAyudaAlCotizar, leerTablasDeAyuda } from '../../infra/cotizador/ayuda'
export {
  ayudaAbiertaAlEntrar,
  type LecturaDeLaAyuda,
  type TablaDeAyuda,
} from '../../entities/cotizador/ayuda'
export {
  leerCotizacion,
  leerCotizacionDelItem,
  leerCotizacionesDelProyecto,
} from '../../infra/cotizador/cotizaciones'
export { type LecturaDeLaCotizacionDelItem } from '../../entities/cotizador/cotizacion-del-item'
export {
  type CajaConfigurada,
  type ConfiguracionDelCotizador,
  type LecturaDeLaConfiguracion,
  type TramoConfigurado,
} from '../../entities/cotizador/filas-de-configuracion'
export {
  TOPE_DE_COTIZACIONES,
  rutaDeLaCotizacion,
  type FilaDeCotizacion,
} from '../../entities/cotizador/cotizacion'
export { type FilaDeLaLista } from '../../entities/cotizador/lista-del-proyecto'
export { type CotizacionConLineas } from '../../entities/cotizador/hoja-de-lectura'
export { type ItemParaCotizar } from '../../entities/cotizador/hoja-editable'

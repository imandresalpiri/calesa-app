// Composición del módulo en el navegador: lo que un componente necesita de `infra/*.client.ts`.
// Separado de `composicion.ts` porque aquel importa `server-only`.
export { leerLeadRapido } from './infra/lead-rapido.client'
export { leerLeadCreado } from './infra/lead-creado.client'
export { leerFichaDelLead } from './infra/ficha.client'
export { leerChoques } from './infra/choques.client'
export {
  leerCatalogosDeEdicion,
  type CatalogosDeEdicion,
} from './infra/catalogos-de-edicion.client'
export {
  alOlvidarDatosDelAlta,
  datosDelAltaEnMemoria,
  leerDatosDelAlta,
  olvidarDatosDelAlta,
  type DatosDelAlta,
} from './infra/contexto-de-alta.client'
export {
  contarSeguimientos,
  leerMasSeguimientos,
  leerSeguimiento,
  leerTiposDeSeguimiento,
} from './infra/seguimientos.client'
export {
  buscarOportunidadesDelLead,
  leerMasOportunidades,
  leerOportunidadesDelAviso,
  leerOportunidadesDelBloque,
} from './infra/oportunidades.client'
export { leerTarjetaDelLead } from './infra/tarjetas.client'
export { leerPaginaDeRecordatorios, leerRecordatorio } from './infra/recordatorios.client'
export { leerEtiquetasConUso } from './infra/etiquetas.client'
export { leerCandidatosDeCartera } from './infra/cartera.client'
export { leerPaginaDeEtapa } from './infra/embudo.client'
export { leerAccesoDelCliente } from './infra/portal.client'
export { leerLoteDePapelera } from './infra/papelera.client'
export { leerCatalogoDelPanel, leerClientesDelPanel } from './infra/panel-para-cotizar.client'

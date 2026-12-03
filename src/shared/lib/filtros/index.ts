// Filtros declarativos de un listado: el esquema, su lectura tolerante de la URL y sus chips.
export {
  SIN_FILTROS,
  type DefFiltro,
  type EsquemaDeFiltros,
  type OpcionDeFiltro,
  type ParametrosDeUrl,
  type SeccionDeFiltros,
  type ValorDeFiltro,
  type ValoresDeFiltros,
} from './esquema'
export {
  CLAVE_DE_CURSOR,
  CLAVE_DE_EDICION_DEL_ITEM,
  CLAVE_DE_PANEL,
  CLAVE_DE_DIALOGO_DEL_ITEM,
  CLAVE_DE_SECCION_DEL_ITEM,
  CLAVE_DE_POR_PAGINA,
  LARGO_MAXIMO_DE_TEXTO,
  PANEL_DE_FILTROS,
  clavesDeFiltro,
  clavesDeUrl,
  escribirFiltro,
  hayFiltros,
  leerFiltros,
  limpiarFiltros,
  parametrosDeFiltros,
} from './url'
export {
  CLAVE_DE_MODO,
  MODOS_DE_FILTROS,
  esquemaDelModo,
  filtrosQueOrdenan,
  leerModo,
  ordenaDeVerdad,
  type ModoDeFiltros,
} from './modo'
export { chipsDe, type Chip } from './chips'
export { cumpleElMinimo, type MinimoDeBusqueda } from './minimo'
export {
  camposFiltrables,
  condicionDeCampo,
  filtroDeCampo,
  type CampoFiltrable,
  type CondicionDeAtributo,
} from './campos'
export { OPCIONES_PARA_BUSCAR, opcionesQueCoinciden } from './opciones'

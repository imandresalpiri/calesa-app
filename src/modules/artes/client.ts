// Entrada del módulo para Client Components: los tipos, lo puro que resuelve un arte con sus datos (`entities/datos/`: el texto de una capa con
// sus líneas vacías, las capas con datos y lo que falta) y la elección del vehículo de ejemplo en el `localStorage` (`recordarElEjemplo`: deja
// elegido el ejemplo antes de abrir el editor de una plantilla).
export {
  capasConDatos,
  tieneDatos,
  type CapaResuelta,
  type CapasConDatos,
  type Falta,
  type ParaResolver,
} from './entities/datos/capas-con-datos'
export { claveDelEjemplo, type EjemploElegido } from './entities/datos/ejemplo-elegido'
export {
  esquemaDelArteParaCompartir,
  esquemaDelDocumentoParaCompartir,
  type ArteParaCompartir,
  type PlantillaParaCompartir,
  type PlantillasParaCompartir,
} from './entities/datos/esquema-para-compartir'
export { textoDeLoQueFalta } from './entities/datos/lo-que-falta'
export { quedoVacio, resolverTexto, type TextoResuelto } from './entities/datos/resolver-texto'
export {
  montosDelEnvio,
  ocultarMontos,
  textoDelEnvio,
  type VersionDelEnvio,
} from './entities/datos/texto-del-envio'
export type {
  DatosDelArte,
  FijosDelArte,
  MontoDelArte,
  TipoDeOrigenDelArte,
} from './entities/datos/tipos'
export { valoresDelArte, type ValoresDelArte } from './entities/datos/valores-del-arte'
export {
  variablesDelArte,
  type CampoDelArte,
  type CatalogoDelArte,
} from './entities/datos/variables-del-arte'
export type { DocumentoDeArte } from './entities/documento'
export {
  FORMATOS_DE_ARTE,
  tipoDelFormato,
  type ClaveDeFormato,
  type Medidas,
  type TipoDeArte,
} from './entities/formatos'
export { rutaDeNuevaPlantilla } from './entities/ruta-de-nueva-plantilla'
export type { ImagenDeArte, PlantillaDeArte } from './entities/tipos'
export {
  ArteDibujadoDiferido,
  PaginasDibujadasDiferidas,
} from './features/editor/components/diferidos-de-compartir'
export type { PaginaDibujada } from './features/editor/components/lienzo/arte-dibujado'
export { recordarElEjemplo } from './features/editor/hooks/ejemplo-recordado'

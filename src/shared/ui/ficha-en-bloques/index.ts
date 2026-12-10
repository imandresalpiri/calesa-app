// La ficha en dos columnas con su índice de bloques (`docs/GLOSARIO.md` › «Índice (de una ficha)», «Bloque (de una ficha)»): el marco
// que comparten las fichas del lead y del vehículo. Interfaz sin reglas de negocio.
export { BloqueDeFicha } from './bloque-de-ficha'
export { CabeceraDeBloque } from './cabecera-de-bloque'
export { VacioDeBloque } from './vacio-de-bloque'
export { EsqueletoDeFichaEnDosColumnas } from './esqueleto-de-ficha-en-dos-columnas'
export {
  ALTO_MINIMO_DE_BLOQUE,
  FILA_CON_LUPA,
  TARJETA_DE_FICHA,
  TITULO_DE_BLOQUE,
  type LadoDelLateral,
} from './estilos'
export { TituloDeBloqueConAccion } from './titulo-con-accion'
// La búsqueda en un bloque (`LupaDelBloque`, `useBusquedaDelBloque`, `useLecturaDeLaBusqueda`, `ResultadoDeLaBusqueda`) se importa por su
// ruta: este barril lo importan también los Server Components de las fichas.
export { FichaEnDosColumnas } from './ficha-en-dos-columnas'
export { IndiceDeBloques, type EntradaDelIndice } from './indice-de-bloques'
export { irAlBloque } from './ir-al-bloque'
export { useIrAlLlegar } from './use-ir-al-llegar'

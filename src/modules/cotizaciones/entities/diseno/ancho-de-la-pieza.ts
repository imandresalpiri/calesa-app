// El ancho de una pieza en columnas de la rejilla (docs/GLOSARIO.md › «Rejilla de la hoja»), como lo cambian el borde y Alt+Shift+←/→ en el editor de la
// hoja: crece hasta toparse con la vecina o el borde (`tamanoQueEntra()`, `ponerTamano()`), nunca la empuja. Puras.
import { COLUMNAS_DE_LA_REJILLA } from '../diseno'
import { anchoEfectivoDelItem } from '../diseno-en-rejilla'

// Una celda siempre lleva su ancho (con nombre o en columnas); las demás piezas, sin ancho, ocupan la fila entera.
export const columnasDe = anchoEfectivoDelItem

// Cuántas columnas deja el borde y el acotado de 1 a 12: los de toda rejilla libre (`shared/lib/rejilla/geometria.ts`).
export { acotarColumnas, columnasPorBorde } from '@/shared/lib/rejilla/geometria'

export const textoDeLasColumnas = (n: number) => `${String(n)}/${String(COLUMNAS_DE_LA_REJILLA)}`

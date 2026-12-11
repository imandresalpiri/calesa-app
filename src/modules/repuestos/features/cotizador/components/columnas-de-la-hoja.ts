import type { BloqueDeCotizacion } from '../../../entities/cotizador/formula'

// Las columnas de un bloque de la hoja, en su orden (como la planilla de la persona): «Importado» suma «Costo × factor» entre «Costo» y «Logística». El ancho de
// cada una es fijo (en `rem`): escribir en una celda nunca la ensancha ni mueve las demás. «Quitar» (sólo en la editable) no lleva título a la vista.
export type ClaveDeColumna =
  'repuesto' | 'cantidad' | 'costo' | 'costo_por_factor' | 'logistica' | 'caja' | 'total' | 'quitar'

export type Columna = { clave: ClaveDeColumna; titulo: string; ancho: number }

const REPUESTO: Columna = { clave: 'repuesto', titulo: 'Repuesto', ancho: 16 }
const CANTIDAD: Columna = { clave: 'cantidad', titulo: 'Cant.', ancho: 7.5 }
const COSTO: Columna = { clave: 'costo', titulo: 'Costo', ancho: 9 }
const COSTO_POR_FACTOR: Columna = {
  clave: 'costo_por_factor',
  titulo: 'Costo × factor',
  ancho: 9.5,
}
const LOGISTICA: Columna = { clave: 'logistica', titulo: 'Logística', ancho: 9.5 }
const CAJA: Columna = { clave: 'caja', titulo: 'Caja', ancho: 11.5 }
const TOTAL: Columna = { clave: 'total', titulo: 'Total', ancho: 13 }
const QUITAR: Columna = { clave: 'quitar', titulo: 'Quitar', ancho: 3 }

/** Las columnas del bloque, en su orden; la de «Quitar» sólo en la hoja editable. */
export function columnasDelBloque(bloque: BloqueDeCotizacion, editable: boolean): Columna[] {
  const columnas =
    bloque === 'importado'
      ? [REPUESTO, CANTIDAD, COSTO, COSTO_POR_FACTOR, LOGISTICA, CAJA, TOTAL]
      : [REPUESTO, CANTIDAD, COSTO, LOGISTICA, CAJA, TOTAL]
  return editable ? [...columnas, QUITAR] : columnas
}

/** El ancho de la tabla: la suma de sus columnas. */
export function anchoDeLasColumnas(columnas: readonly Columna[]): number {
  return columnas.reduce((suma, c) => suma + c.ancho, 0)
}

// La celda de un número del cuerpo: a la derecha, con su línea de cuadrícula.
export const CELDA_NUMERICA = 'border-r border-(--color-line) py-1 text-right tabular-nums'
export const CELDA_DE_TEXTO = 'border-r border-(--color-line) py-1'

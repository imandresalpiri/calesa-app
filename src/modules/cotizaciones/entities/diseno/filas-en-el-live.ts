// Las filas y columnas de un bloque de tabla en el inspector, para elegir qué esconde en el Modo Live (docs/GLOSARIO.md › «Ayuda en el Live»). Una fila no
// tiene id estable (publicar la tabla la reescribe): se reconoce por sus valores, como la compara la base (igualdad de jsonb). Puro.
import { sinTildes } from '@/shared/lib/catalogo/nombre'
import type { ColumnaDelCatalogo } from '../catalogo-de-tablas'
import { esquemaFilaOculta, type FilaOculta } from '../diseno'
import { celdaDeTabla } from '../tabla-de-ayuda'
import { columnasMostradas, type BloqueDeTabla } from './tabla-del-bloque'

// Los valores de una fila de la tabla viva, como los lee el inspector.
export type FilaDeLaTabla = Readonly<Record<string, unknown>>

// La identidad de una fila: sus claves en orden y sus valores en JSON (`1` y `1.0` son el mismo número, como en jsonb; `"1"` es otro valor).
export const claveDeLaFila = (fila: FilaDeLaTabla): string =>
  JSON.stringify(
    Object.keys(fila)
      .sort()
      .map((k) => [k, fila[k]]),
  )

export const mismaFila = (a: FilaDeLaTabla, b: FilaDeLaTabla): boolean =>
  claveDeLaFila(a) === claveDeLaFila(b)

// La fila como se guarda al esconderla; nula si el diseño no la puede guardar (un valor nulo, una lista o un texto de más de 200 caracteres).
export function filaParaOcultar(fila: FilaDeLaTabla): FilaOculta | null {
  const leida = esquemaFilaOculta.safeParse(fila)
  return leida.success ? leida.data : null
}

// Lo que se lee de una fila en su casilla: los valores de las columnas que muestra el bloque, unidos con « · » (sin columnas, todos los suyos).
export function etiquetaDeLaFila(
  fila: FilaDeLaTabla,
  columnas: readonly Pick<ColumnaDelCatalogo, 'clave' | 'tipo'>[],
  locale: string,
): string {
  const cuales =
    columnas.length > 0 ? columnas : Object.keys(fila).map((clave) => ({ clave, tipo: 'texto' }))
  return cuales.map((c) => celdaDeTabla(fila[c.clave], c.tipo, locale).texto).join(' · ')
}

export type FilaConEtiqueta = { fila: FilaDeLaTabla; etiqueta: string }

// Una página de las filas que dicen lo buscado (sin tildes ni mayúsculas, desde la primera letra). Una página que ya no existe (se buscó otra cosa) es la última.
export function paginaDeFilas(
  filas: readonly FilaConEtiqueta[],
  filtro: string,
  pagina: number,
  tamano: number,
): { filas: FilaConEtiqueta[]; pagina: number; hayAnterior: boolean; haySiguiente: boolean } {
  const buscada = sinTildes(filtro.trim())
  const halladas =
    buscada === '' ? filas : filas.filter((f) => sinTildes(f.etiqueta).includes(buscada))
  const ultima = Math.max(0, Math.ceil(halladas.length / tamano) - 1)
  const actual = Math.min(Math.max(0, pagina), ultima)
  return {
    filas: halladas.slice(actual * tamano, (actual + 1) * tamano),
    pagina: actual,
    hayAnterior: actual > 0,
    haySiguiente: actual < ultima,
  }
}

// Las filas escondidas que la tabla ya no tiene (alguien las editó o las quitó): en el Live volverían a verse si vuelven, y no se reconocen.
export function filasQueFaltan(
  ocultas: readonly FilaOculta[],
  leidas: readonly FilaDeLaTabla[],
): FilaOculta[] {
  const presentes = new Set(leidas.map(claveDeLaFila))
  return ocultas.filter((o) => !presentes.has(claveDeLaFila(o)))
}

export type ColumnaEnElLive = { columna: string; etiqueta: string; visible: boolean }

// Las columnas que muestra el bloque (sin lista, todas las de la tabla) y si cada una se ve en el Live. `todasOcultas`: en el Live la tabla no se dibuja.
export function columnasDelBloqueEnElLive(
  bloque: BloqueDeTabla,
  catalogo: readonly ColumnaDelCatalogo[],
): { columnas: ColumnaEnElLive[]; todasOcultas: boolean } {
  const etiquetas = new Map(catalogo.map((c) => [c.clave, c.etiqueta]))
  const ocultas = new Set(bloque.columnas_ocultas_en_live ?? [])
  const columnas = columnasMostradas(
    bloque,
    catalogo.map((c) => c.clave),
  )
    .filter((c) => etiquetas.has(c.columna))
    .map((c) => ({
      columna: c.columna,
      etiqueta: etiquetas.get(c.columna) ?? c.columna,
      visible: !ocultas.has(c.columna),
    }))
  return { columnas, todasOcultas: columnas.length > 0 && columnas.every((c) => !c.visible) }
}

import type { z } from 'zod'
import type { esquemaAyudaDeLaHoja } from './hoja-esquema'

// La ayuda de una celda como la recibe la hoja (`cotizacion_hoja()`, docs/GLOSARIO.md › «Ayuda (de una celda)» y «Bloque de la ayuda»): la lista de bloques
// del diseño ya recortada al nivel de quien mira. La de antes llega también como bloques: la hoja no conoce otra forma.
export type EnlaceDeLaAyuda = { titulo: string; url: string }

// Cómo casa una fila de la tabla con la hoja («Tu vehículo»): una columna por un nodo que se ve o por un dato del vehículo.
export type CasaDeLaFila = { columna: string; nodo: string } | { columna: string; campo: string }

// Una columna que muestra un bloque de tabla y el nodo que llena al tocar su valor (nulo: no llena nada, o llena un nodo que quien mira no ve).
export type ColumnaDeLaAyudaEnLaHoja = { columna: string; llena: string | null }

export type BloqueEnLaHoja =
  | { tipo: 'titulo'; texto: string }
  | { tipo: 'texto'; texto: string }
  | { tipo: 'enlaces'; enlaces: EnlaceDeLaAyuda[] }
  | {
      tipo: 'tabla'
      tabla: string
      // Nulo: todas las que quien mira lee.
      columnas: ColumnaDeLaAyudaEnLaHoja[] | null
      resaltar: boolean
      // Sólo con `resaltar`, y nulo si la tabla no casa con la hoja.
      casa: CasaDeLaFila[] | null
      // El id de la tabla viva, sólo a quien configura el origen (y nunca en el Live: ahí no se edita desde la ayuda).
      id: string | null
      // Con el Live encendido, el lugar del bloque en la ayuda del diseño: la tabla se pide con él a `cotizacion_tabla()`, que quita lo que esconde.
      // Nulo fuera del Live.
      indiceEnElLive: number | null
    }

export type AyudaDeCelda = readonly BloqueEnLaHoja[]

type CrudoDeLaAyuda = z.infer<typeof esquemaAyudaDeLaHoja>
type CrudoDelBloque = CrudoDeLaAyuda[number]
type CrudoDeLaTabla = Extract<CrudoDelBloque, { tipo: 'tabla' }>

const columnasDe = (columnas: CrudoDeLaTabla['columnas']): ColumnaDeLaAyudaEnLaHoja[] | null =>
  columnas?.map((c) => ({ columna: c.columna, llena: c.llena ?? null })) ?? null

// Una tabla en el Live (docs/GLOSARIO.md › «Ayuda en el Live»): sin las columnas que oculta (si las nombra; si no, las recorta la base), sin su id y con
// su lugar en el diseño. Sin lugar (una base que no lo manda) o sin ninguna columna nombrada que se vea, no va.
function tablaEnElLive(b: CrudoDeLaTabla): BloqueEnLaHoja | null {
  if (b.indice === undefined) return null
  const ocultas = new Set(b.columnas_ocultas_en_live ?? [])
  const columnas = b.columnas?.filter((c) => !ocultas.has(c.columna))
  if (columnas?.length === 0) return null
  // Casar pide todas sus columnas: si una está oculta, la fila ya no casa (y su clave no viaja).
  const casa = b.casa?.some((c) => ocultas.has(c.columna)) === true ? null : (b.casa ?? null)
  return {
    tipo: 'tabla',
    tabla: b.tabla,
    columnas: columnasDe(columnas),
    resaltar: b.resaltar === true,
    casa,
    id: null,
    indiceEnElLive: b.indice,
  }
}

const tablaFueraDelLive = (b: CrudoDeLaTabla): BloqueEnLaHoja => ({
  tipo: 'tabla',
  tabla: b.tabla,
  columnas: columnasDe(b.columnas),
  resaltar: b.resaltar === true,
  casa: b.casa ?? null,
  id: b.id ?? null,
  indiceEnElLive: null,
})

// Un bloque de lo que manda la base (las claves que no vinieron) a lo que dibuja la hoja (nulo); nulo si el Live lo esconde.
function bloqueDeLaHoja(b: CrudoDelBloque, live: boolean): BloqueEnLaHoja | null {
  if (b.tipo === 'tabla') return live ? tablaEnElLive(b) : tablaFueraDelLive(b)
  if (live && b.oculto_en_live === true) return null
  return b.tipo === 'enlaces'
    ? { tipo: 'enlaces', enlaces: b.enlaces }
    : { tipo: b.tipo, texto: b.texto }
}

// Con el Live encendido (`live`, la cookie que lee el servidor), sin lo que el diseño esconde en el Live: así no llega al navegador. Nulo si no queda ningún bloque.
export function ayudaDeLaHoja(
  crudo: CrudoDeLaAyuda | undefined,
  live: boolean,
): AyudaDeCelda | null {
  if (crudo === undefined) return null
  const bloques = crudo.flatMap((b) => bloqueDeLaHoja(b, live) ?? [])
  return bloques.length === 0 ? null : bloques
}

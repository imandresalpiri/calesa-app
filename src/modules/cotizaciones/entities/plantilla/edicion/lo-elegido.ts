// Lo que el panel dice de lo elegido antes de sus campos: cómo se llama («B4», «A2:C4», «Columna B», «Fila 3»), qué contiene («Texto», «Dato»… o «Varias» si las
// celdas elegidas muestran cosas distintas) y la cuadrícula recortada con que se dibuja su muestra. Puro.
import type {
  CeldaDeLaTarjeta,
  ContenidoDeLaCelda,
  PlantillaEnCuadricula,
} from '../../cuadricula-de-la-tarjeta'
import { letraDeColumna } from './columnas'
import { celdaEn, celdasConAnclaEn, rectDeLaCelda, type MapaDeLaGrilla } from './mapa-de-la-grilla'
import { casillasVacias, iguales } from './piezas'
import type { Seleccion } from './seleccion'
import type { Rect } from './tipos'

export const VARIAS = 'Varias'

// «Contenido» como lo elige la persona: la lista de respaldo y las condiciones son «Dato».
export type TipoDeContenido = 'texto' | 'dato' | 'logo' | 'foto_del_asesor' | 'vacio'

export const NOMBRES_DEL_TIPO: Readonly<Record<TipoDeContenido, string>> = {
  texto: 'Texto',
  dato: 'Dato',
  logo: 'Logo',
  foto_del_asesor: 'Foto del asesor',
  vacio: 'Vacío',
}

export const tipoDelContenido = (c: ContenidoDeLaCelda | null): TipoDeContenido =>
  c === null ? 'vacio' : c.tipo === 'respaldo' || c.tipo === 'condiciones' ? 'dato' : c.tipo

// `B4` si `r` es una casilla o una celda combinada entera; si no, `A2:C4`. Con columnas, «Columna B» o «Columnas B a D».
export function nombreDeLoElegido(
  sel: Extract<Seleccion, { tipo: 'celdas' | 'columnas' }>,
  r: Rect,
  mapa: MapaDeLaGrilla,
  p: PlantillaEnCuadricula,
): string {
  if (sel.tipo === 'columnas') {
    return r.k0 === r.k1
      ? `Columna ${letraDeColumna(r.k0)}`
      : `Columnas ${letraDeColumna(r.k0)} a ${letraDeColumna(r.k1)}`
  }
  const casilla = (f: number, k: number) => `${letraDeColumna(k)}${String(f + 1)}`
  const primera = casilla(r.f0, r.k0)
  const suya = celdaEn(mapa, p, { f: r.f0, k: r.k0 })?.rect ?? {
    f0: r.f0,
    k0: r.k0,
    f1: r.f0,
    k1: r.k0,
  }
  return iguales(suya, r) ? primera : `${primera}:${casilla(r.f1, r.k1)}`
}

const VACIO: ContenidoDeLaCelda = { tipo: 'vacio' }
// Un texto sin letras se ve como una casilla vacía.
const comparable = (c: ContenidoDeLaCelda): ContenidoDeLaCelda =>
  c.tipo === 'texto' && !('partes' in c) && c.texto === '' ? VACIO : c

// El contenido de lo elegido: el común (nulo, una casilla sin celda) o `varias` si las celdas y las casillas vacías no muestran lo mismo.
export function contenidoDeLoElegido(
  p: PlantillaEnCuadricula,
  mapa: MapaDeLaGrilla,
  r: Rect,
): { varias: boolean; contenido: ContenidoDeLaCelda | null } {
  const contenidos = [
    ...celdasConAnclaEn(mapa, p, r).map((c) => c.celda.contenido),
    ...casillasVacias(mapa, r).map(() => VACIO),
  ]
  const [primero = VACIO] = contenidos
  if (contenidos.some((c) => !iguales(comparable(c), comparable(primero))))
    return { varias: true, contenido: null }
  return {
    varias: false,
    contenido: celdaEn(mapa, p, { f: r.f0, k: r.k0 })?.celda.contenido ?? null,
  }
}

// La parte de una celda que cae dentro de `r`: su ancla y lo que abarca, recortados. Nula si queda fuera.
function recortada(
  c: CeldaDeLaTarjeta,
  mapa: MapaDeLaGrilla,
  p: PlantillaEnCuadricula,
  r: Rect,
): CeldaDeLaTarjeta | null {
  const suya = rectDeLaCelda(mapa, c)
  if (suya === null) return null
  const f0 = Math.max(suya.f0, r.f0)
  const f1 = Math.min(suya.f1, r.f1)
  const k0 = Math.max(suya.k0, r.k0)
  const k1 = Math.min(suya.k1, r.k1)
  const fila = p.filas[f0]
  const columna = p.columnas[k0]
  if (f0 > f1 || k0 > k1 || fila === undefined || columna === undefined) return null
  return {
    ...c,
    fila: fila.id,
    columna: columna.id,
    abarca_filas: f1 - f0 + 1,
    abarca_columnas: k1 - k0 + 1,
  }
}

// La cuadrícula de la muestra: sólo las filas y columnas de `r`. Con `conSuRegla` (la muestra de una fila) cada fila conserva su «Ocultar si…»; sin ella (la de una
// celda) se dibuja siempre, para ver cómo queda lo elegido.
export function cuadriculaDeLaMuestra(
  p: PlantillaEnCuadricula,
  mapa: MapaDeLaGrilla,
  r: Rect,
  conSuRegla: boolean,
): PlantillaEnCuadricula {
  return {
    forma: p.forma,
    columnas: p.columnas.slice(r.k0, r.k1 + 1),
    filas: p.filas
      .slice(r.f0, r.f1 + 1)
      .map((f) => (conSuRegla ? f : { id: f.id, alto: f.alto, ocultar_si: 'nunca' })),
    celdas: p.celdas.flatMap((c) => {
      const parte = recortada(c, mapa, p, r)
      return parte === null ? [] : [parte]
    }),
  }
}

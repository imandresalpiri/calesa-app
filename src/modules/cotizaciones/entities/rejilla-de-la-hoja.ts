// La rejilla de la hoja (docs/GLOSARIO.md › «Rejilla de la hoja»): 12 columnas en cada sección (para sus ítems) y 12 para las secciones, y cada pieza
// en su posición (columna y fila, «Posición (en la rejilla)»). Desde que la hoja mide 64 rem (`5xl` de `@container/secciones`) cada pieza va en su lugar y su
// tamaño guardados, mida lo que mida su sección. Debajo, una pieza de N columnas toma su ancho cuando le tocan al menos 16 rem; una rejilla entera dibuja las
// posiciones desde el corte de su pieza más exigente (`corteDeLaRejilla()`) y, si no llega, apila en orden de lectura (fila y luego columna). Como los cortes
// van en rem, al 200 % la rejilla colapsa sola. Puro y sin Zod (la hoja lo lleva al navegador sin el esquema del diseño): las clases que lo
// dibujan son las de `features/hoja/components/clases-de-la-rejilla.ts`.
import {
  areaDe,
  celdasDe,
  COLUMNAS_DE_LA_REJILLA,
  type Area,
  type Posicion,
} from '@/shared/lib/rejilla/rejilla'
import type { AnchoDeCelda } from './diseno'

// Lo genérico de toda rejilla libre (las 12 columnas, las 200 filas, pisarse, el orden de lectura, las pistas) vive en `shared/lib/rejilla`: la hoja lo
// toma de ahí y suma lo suyo (los cortes, los anchos con nombre, el tope de 4 filas, el flujo).
export {
  ALTO_DE_UNA_FILA_VACIA,
  areaDe,
  celdasDe,
  COLUMNAS_DE_LA_REJILLA,
  enOrdenDeLectura,
  FILAS_DE_LA_REJILLA,
  pistasDeLasFilas,
  sePisan,
  ultimaFila,
  type Area,
  type PiezaEnLaRejilla,
  type Posicion,
} from '@/shared/lib/rejilla/rejilla'

// Las filas que puede ocupar una pieza de la hoja (sin `alto`, las que pida su contenido). `diseno.ts` lo valida. 40 piezas de 4 filas que no caben lado a
// lado ocupan 160 de las 200.
export const MAXIMO_DE_FILAS = 4

// Los anchos con nombre de los diseños guardados, en columnas.
export const COLUMNAS_DE_CADA_ANCHO = { completo: 12, mitad: 6, tercio: 4 } as const

export const columnasDeLaCelda = (ancho: AnchoDeCelda): number =>
  typeof ancho === 'number' ? ancho : COLUMNAS_DE_CADA_ANCHO[ancho]

// Lo que dice cuántas columnas ocupa un ítem (el de la hoja y el del diseño): la celda, con nombre o en número; los demás, toda la fila si no dicen.
export type AnchoDelItem =
  | { tipo: 'celda'; ancho: AnchoDeCelda }
  | {
      tipo: 'atajos' | 'variante' | 'interruptor' | 'subtotal' | 'total' | 'vehiculo'
      ancho?: number
    }

export const columnasDelItem = (item: AnchoDelItem): number =>
  item.tipo === 'celda' ? columnasDeLaCelda(item.ancho) : (item.ancho ?? COLUMNAS_DE_LA_REJILLA)

// Lo mínimo que una pieza que no ocupa la fila entera tiene que medir, mientras la hoja no llega a 64 rem.
export const ANCHO_MINIMO_DE_UNA_PIEZA = 16

// Los cortes de contenedor de Tailwind desde el primero que deja dos piezas lado a lado, en rem. El último es el de la hoja: desde él manda lo guardado.
export const CORTES = {
  lg: 32,
  xl: 36,
  '2xl': 42,
  '3xl': 48,
  '4xl': 56,
  '5xl': 64,
} as const
export type Corte = keyof typeof CORTES
const ORDEN_DE_LOS_CORTES = Object.keys(CORTES) as Corte[]

// Desde qué corte una pieza de N columnas toma su ancho: el primero en que N/12 del contenedor mide 16 rem o más (12 → siempre; 6 a 11 → `lg`; 5 →
// `2xl`; 4 → `3xl`; 3 → `5xl`); 1 y 2 nunca llegan y van desde el último (`5xl`): un corte más alto apilaría su rejilla entera en una laptop.
export function corteDe(columnas: number): Corte | 'siempre' {
  if (columnas >= COLUMNAS_DE_LA_REJILLA) return 'siempre'
  const alcanza = ORDEN_DE_LOS_CORTES.find(
    (c) => (CORTES[c] * columnas) / COLUMNAS_DE_LA_REJILLA >= ANCHO_MINIMO_DE_UNA_PIEZA,
  )
  return alcanza ?? '5xl'
}

// Una pieza que ocupa toda su fila no tiene al lado con qué compartir filas: su alto no cambia nada.
export const altoSirve = (columnas: number): boolean => columnas < COLUMNAS_DE_LA_REJILLA

// Una sección sin ancho es «Automática»: la mitad desde que el contenedor de las secciones mide 64 rem (lo de siempre), si no la fila entera.
export const SECCION_AUTOMATICA = { columnas: 6, corte: '5xl' } as const

// El orden de los cortes, del más chico al más exigente: el de una rejilla es el más exigente de sus piezas.
const ORDEN_CON_SIEMPRE: readonly (Corte | 'siempre')[] = ['siempre', ...ORDEN_DE_LOS_CORTES]

// Desde qué corte una rejilla dibuja las posiciones: el más exigente de sus piezas (una sección «Automática» cuenta como `5xl`). Sin piezas, siempre.
export function corteDeLaRejilla(cortes: Iterable<Corte | 'siempre'>): Corte | 'siempre' {
  let indice = 0
  for (const c of cortes) indice = Math.max(indice, ORDEN_CON_SIEMPRE.indexOf(c))
  return ORDEN_CON_SIEMPRE[indice] ?? 'siempre'
}

// Cómo CSS acomoda solas unas piezas en orden, sin `dense` y con cada una en su ancho (la regla del «mismo dibujo»): el cursor empieza en la fila 1,
// columna 1; cada pieza avanza la columna hasta caber sin pisar nada y, si no hay lugar en esa fila, pasa a la siguiente desde la columna 1. Tras
// ponerla, el cursor queda donde termina. Por eso los inicios crecen en orden de lectura: la lista y la lectura coinciden.
export function colocarEnFlujo(piezas: readonly { ancho: number; alto: number }[]): Posicion[] {
  const ocupadas = new Set<number>()
  const posiciones: Posicion[] = []
  let cursor: Posicion = { columna: 1, fila: 1 }
  for (const p of piezas) {
    const ancho = Math.min(Math.max(p.ancho, 1), COLUMNAS_DE_LA_REJILLA)
    const alto = Math.max(p.alto, 1)
    const lugar = siguienteLugar(ocupadas, cursor, ancho, alto)
    for (const c of celdasDe(areaEn(lugar, ancho, alto))) ocupadas.add(c)
    posiciones.push(lugar)
    cursor = { columna: lugar.columna + ancho, fila: lugar.fila }
  }
  return posiciones
}

const areaEn = (p: Posicion, ancho: number, alto: number): Area =>
  areaDe({ posicion: p, ancho, alto })

// Desde el cursor, el primer lugar donde la pieza entra sin pisar nada: avanza la columna y, si en esa fila no hay, pasa a la siguiente desde la 1.
function siguienteLugar(
  ocupadas: ReadonlySet<number>,
  desde: Posicion,
  ancho: number,
  alto: number,
): Posicion {
  let { columna, fila } = desde
  for (;;) {
    for (; columna + ancho - 1 <= COLUMNAS_DE_LA_REJILLA; columna++) {
      const area = areaEn({ columna, fila }, ancho, alto)
      if (![...celdasDe(area)].some((c) => ocupadas.has(c))) return { columna, fila }
    }
    fila += 1
    columna = 1
  }
}

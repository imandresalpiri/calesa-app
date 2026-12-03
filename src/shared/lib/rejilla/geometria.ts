// La geometría de una rejilla libre del lienzo de un editor (la hoja de cotizar, el acomodo de «Nuevo lead»), para saber sobre qué celda cae lo que se
// arrastra, dónde dibujar la marca y cuánto pide un borde (docs/DECISIONES.md › «La hoja en una rejilla libre»). Se mide del navegador
// (`shared/ui/rejilla/medir-la-rejilla.ts`: las pistas de `grid-template-columns/rows`, los huecos y el relleno) y llega en los px de la propia rejilla: el
// punto de la pantalla ya viene dividido por la escala del lienzo (`zoom`), así la marca se dibuja con esas mismas medidas. Puras.
import { COLUMNAS_DE_LA_REJILLA, type Posicion, type Tamano } from './rejilla'

export type GeometriaDeLaRejilla = {
  // Dónde empieza la primera pista, desde el borde de relleno de la rejilla.
  izquierda: number
  arriba: number
  // El ancho de cada columna y el alto de cada fila medida.
  columnas: readonly number[]
  filas: readonly number[]
  huecoX: number
  huecoY: number
  // Lo que mide una fila que todavía no existe (debajo de la última): la de una fila vacía.
  altoDeUnaFilaNueva: number
}

export type Punto = { x: number; y: number }
export type Rectangulo = { izquierda: number; arriba: number; ancho: number; alto: number }

// Lo que pasaría al soltar donde está la marca: libre; pisa a otra pieza, se sale, ahí no va; o la vista apila (no se acomoda nada).
export type EstadoDeLaMarca = 'libre' | 'pisa' | 'se_sale' | 'no_admite' | 'apilada'

// La marca que dibuja un lienzo mientras se arrastra: en qué lugar del arrastre (`en`, el id de su rejilla o de su lista), con qué estado y texto, y el
// recuadro que ocuparía la pieza en px de esa rejilla (nulo: todo el lugar).
export type MarcaDibujada = {
  en: string
  estado: EstadoDeLaMarca
  texto: string
  recuadro: Rectangulo | null
}

// Un eje de la rejilla: sus pistas medidas, su hueco y lo que mide una pista que no se midió.
type Eje = { pistas: readonly number[]; hueco: number; nueva: number }

const columnasDe = (g: GeometriaDeLaRejilla): Eje => ({
  pistas: g.columnas,
  hueco: g.huecoX,
  nueva: g.columnas.at(-1) ?? 0,
})
const filasDe = (g: GeometriaDeLaRejilla): Eje => ({
  pistas: g.filas,
  hueco: g.huecoY,
  nueva: g.altoDeUnaFilaNueva,
})
const pista = (eje: Eje, i: number) => eje.pistas[i - 1] ?? eje.nueva

// Dónde empieza la pista `indice` (desde 1), desde la primera.
function inicioDe(eje: Eje, indice: number) {
  let inicio = 0
  for (let i = 1; i < indice; i++) inicio += pista(eje, i) + eje.hueco
  return inicio
}

// La pista (desde 1) en que cae `x`: la mitad de cada hueco es de la pista de cada lado; antes de la primera, la primera; acotada a `maximo`.
function pistaEn(x: number, eje: Eje, maximo: number) {
  let fin = 0
  for (let i = 1; i < maximo; i++) {
    fin += pista(eje, i)
    if (x < fin + eje.hueco / 2) return i
    fin += eje.hueco
  }
  return maximo
}

// El largo de `n` pistas desde la `desde`, con los huecos de entre ellas.
function largo(eje: Eje, desde: number, n: number) {
  let total = 0
  for (let i = desde; i < desde + n; i++) total += pista(eje, i)
  return total + eje.hueco * Math.max(0, n - 1)
}

// La celda bajo un punto (en px de la rejilla): la columna de 1 a 12 y la fila hasta `filaMaxima` (la siguiente a la última ocupada: soltar debajo de
// todo crea esa fila).
export function celdaBajo(punto: Punto, g: GeometriaDeLaRejilla, filaMaxima: number): Posicion {
  return {
    columna: pistaEn(punto.x - g.izquierda, columnasDe(g), Math.max(1, g.columnas.length)),
    fila: pistaEn(punto.y - g.arriba, filasDe(g), Math.max(1, filaMaxima)),
  }
}

// El recuadro de la marca: el área que ocuparía la pieza en `destino`, en px de la rejilla (lo que no entra en las 12 columnas se corta en el borde).
export function rectanguloDeLaMarca(
  destino: Posicion,
  tamano: Tamano,
  g: GeometriaDeLaRejilla,
): Rectangulo {
  const columnas = Math.max(1, Math.min(tamano.ancho, g.columnas.length - destino.columna + 1))
  return {
    izquierda: g.izquierda + inicioDe(columnasDe(g), destino.columna),
    arriba: g.arriba + inicioDe(filasDe(g), destino.fila),
    ancho: largo(columnasDe(g), destino.columna, columnas),
    alto: largo(filasDe(g), destino.fila, tamano.alto),
  }
}

// Cuántas filas pide el borde inferior llevado a `y` (en px de la rejilla) por una pieza que empieza en `filaDeInicio`: de 1 a `altoMaximo` (el tope de
// filas de quien la usa; lo que de verdad entra lo decide su `tamanoQueEntra()`).
export function filasPorBorde(
  y: number,
  g: GeometriaDeLaRejilla,
  filaDeInicio: number,
  altoMaximo: number,
): number {
  const filas = filasDe(g)
  const desde = g.arriba + inicioDe(filas, filaDeInicio)
  const desdeSuFila = { ...filas, pistas: filas.pistas.slice(filaDeInicio - 1) }
  return Math.max(1, Math.min(altoMaximo, pistaEn(y - desde, desdeSuFila, altoMaximo)))
}

export const acotarColumnas = (n: number): number =>
  Math.max(1, Math.min(COLUMNAS_DE_LA_REJILLA, Math.round(n)))

// Las columnas que deja el borde derecho arrastrado: lo que mide la pieza desde su inicio hasta el puntero, en columnas de su rejilla (redondeado, de 1 a
// 12). `anchoDeLaRejilla` es el de sus columnas con los huecos; un ancho que no se pudo medir deja las de antes.
export function columnasPorBorde(
  desdeElInicio: number,
  anchoDeLaRejilla: number,
  antes: number,
): number {
  if (!(anchoDeLaRejilla > 0) || !Number.isFinite(desdeElInicio)) return antes
  return acotarColumnas((desdeElInicio / anchoDeLaRejilla) * COLUMNAS_DE_LA_REJILLA)
}

// Dónde empieza la primera fila, desde el borde de relleno, en una rejilla más alta que sus filas (`alto`: su caja sin rellenos ni bordes). Con las filas
// pegadas al final (`align-content: end`, la rejilla de las celdas de una sección con las piezas abajo: docs/GLOSARIO.md › «Alineación (de la sección)»),
// lo que sobra; al inicio, 0.
export function inicioDeLasFilas({
  alto,
  filas,
  hueco,
  alineadas,
}: {
  alto: number
  filas: readonly number[]
  hueco: number
  alineadas: 'inicio' | 'fin'
}): number {
  if (alineadas === 'inicio' || filas.length === 0) return 0
  const ocupado = filas.reduce((suma, fila) => suma + fila, 0) + hueco * (filas.length - 1)
  return Math.max(0, alto - ocupado)
}

// Cómo van las filas según el `align-content` resuelto de la rejilla. Al final con cualquiera de sus formas: `content-end` de Tailwind escribe `flex-end`, y
// Chromium lo devuelve como `flow-end`; también `end`, `safe end` o `unsafe end`. Todo lo demás (`normal`, `start`, `stretch`…), al inicio.
export const alineacionDeLasFilas = (alignContent: string): 'inicio' | 'fin' =>
  /(^|[\s-])end$/.test(alignContent.trim()) ? 'fin' : 'inicio'

// La letra raíz del navegador sin tocar, en px: con ella 80 rem son 1.280 px.
export const LETRA_DE_SIEMPRE = 16

// Lo que mide, con la letra raíz del navegador en `letra` px, un lienzo que con la de siempre mide `ancho`: los cortes de lo que dibuja van en rem y crecen con
// ella. Una letra que no se pudo medir deja el ancho de siempre.
export const anchoConLaLetra = (ancho: number, letra: number): number =>
  Number.isFinite(letra) && letra > 0 ? (ancho * letra) / LETRA_DE_SIEMPRE : ancho

// Cuánto se achica un lienzo de `mide` px para entrar en `disponible` (nunca agranda). Sin medida todavía, sin achicar.
export const escalaParaEntrar = (mide: number, disponible: number): number =>
  disponible > 0 && mide > disponible ? disponible / mide : 1

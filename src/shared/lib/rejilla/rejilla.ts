// La rejilla libre (docs/GLOSARIO.md › «Rejilla libre»): 12 columnas y cada pieza en su posición (columna y fila desde 1), con su ancho en columnas y su
// alto en filas. Nada se corre solo: dos piezas no comparten una celda y la lista se lee en orden de lectura (fila y luego columna). La usan la hoja de
// cotizar (`cotizaciones`, con sus cortes y su tope de 4 filas) y el acomodo de «Nuevo lead» (`leads`). Puras.

export const COLUMNAS_DE_LA_REJILLA = 12
// La última fila que puede ocupar una pieza.
export const FILAS_DE_LA_REJILLA = 200
// Lo que mide una fila sin ninguna pieza (un lugar libre que se dejó a propósito): si colapsara, el lienzo y lo dibujado no coincidirían.
export const ALTO_DE_UNA_FILA_VACIA = '2.5rem'

// Dónde empieza una pieza en su rejilla (las dos de 1 en adelante).
export type Posicion = { columna: number; fila: number }
// Una pieza ya medida: su posición, sus columnas y sus filas.
export type PiezaEnLaRejilla = { posicion: Posicion; ancho: number; alto: number }
export type Tamano = { ancho: number; alto: number }
// Alt+flechas: una celda en esa dirección.
export type Direccion = 'izquierda' | 'derecha' | 'arriba' | 'abajo'

// Lo que ocupa una pieza en su rejilla, como un área cerrada.
export type Area = { columna: number; fila: number; hastaColumna: number; hastaFila: number }

export const areaDe = (p: PiezaEnLaRejilla): Area => ({
  columna: p.posicion.columna,
  fila: p.posicion.fila,
  hastaColumna: p.posicion.columna + p.ancho - 1,
  hastaFila: p.posicion.fila + p.alto - 1,
})

export const sePisan = (a: PiezaEnLaRejilla, b: PiezaEnLaRejilla): boolean => {
  const x = areaDe(a)
  const y = areaDe(b)
  return (
    x.columna <= y.hastaColumna &&
    y.columna <= x.hastaColumna &&
    x.fila <= y.hastaFila &&
    y.fila <= x.hastaFila
  )
}

// Cada celda de un área, como un número (`(fila - 1) * 12 + columna - 1`): lo que la validación y el editor marcan como ocupado.
export function* celdasDe(area: Area): Generator<number> {
  for (let f = area.fila; f <= area.hastaFila; f++) {
    for (let c = area.columna; c <= area.hastaColumna; c++)
      yield (f - 1) * COLUMNAS_DE_LA_REJILLA + c - 1
  }
}

// La última fila que ocupa alguna pieza (0 sin piezas).
export const ultimaFila = (piezas: Iterable<PiezaEnLaRejilla>): number => {
  let ultima = 0
  for (const p of piezas) ultima = Math.max(ultima, p.posicion.fila + p.alto - 1)
  return ultima
}

// Una lista en orden de lectura: por fila y luego por columna, estable. Si a alguna le falta la posición (un diseño de fixture), la lista como vino.
export function enOrdenDeLectura<T>(
  lista: readonly T[],
  posicionDe: (x: T) => Posicion | undefined,
): T[] {
  const conPosicion = lista.map((x, i) => ({ x, i, p: posicionDe(x) }))
  if (conPosicion.some((e) => e.p === undefined)) return [...lista]
  return conPosicion
    .sort((a, b) => {
      const pa = a.p as Posicion
      const pb = b.p as Posicion
      return pa.fila - pb.fila || pa.columna - pb.columna || a.i - b.i
    })
    .map((e) => e.x)
}

// Las pistas de las filas de una rejilla que dibuja posiciones (`grid-template-rows`): `auto` la que ocupa alguna pieza y `ALTO_DE_UNA_FILA_VACIA` la que
// no; `filasExtra` suma filas vacías al final (la del «+» del lienzo). Las corridas de 3 o más van con `repeat()`, para que el estilo no crezca.
export function pistasDeLasFilas(piezas: readonly PiezaEnLaRejilla[], filasExtra = 0): string {
  const ultima = ultimaFila(piezas)
  const ocupada = new Array<boolean>(ultima + filasExtra).fill(false)
  for (const p of piezas) {
    for (let f = p.posicion.fila; f < p.posicion.fila + p.alto; f++) ocupada[f - 1] = true
  }
  const pistas: string[] = []
  let i = 0
  while (i < ocupada.length) {
    let j = i
    while (j < ocupada.length && ocupada[j] === ocupada[i]) j++
    const pista = ocupada[i] === true ? 'auto' : ALTO_DE_UNA_FILA_VACIA
    const n = j - i
    pistas.push(n >= 3 ? `repeat(${String(n)},${pista})` : Array<string>(n).fill(pista).join(' '))
    i = j
  }
  return pistas.join(' ')
}

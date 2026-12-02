// Los dos grupos de filas de una rejilla libre más alta que sus piezas (docs/GLOSARIO.md › «Alineación (de la sección)»): las piezas «arriba»
// desde el borde de arriba, las «abajo» pegadas al de abajo y el hueco entre los dos. Es una sola rejilla CSS: las filas de arriba, una pista que se queda con
// lo que sobra y las de abajo; cada grupo conserva sus columnas, sus huecos y sus piezas de varias filas, y nada se encima. Por eso la fila **del diseño** (la
// que se guarda, se anuncia y se elige) y la **dibujada** (la de `grid-row`) son dos números: aquí se pasa de una a la otra. Puras.
import {
  enOrdenDeLectura,
  pistasDeLasFilas,
  ultimaFila,
  type PiezaEnLaRejilla,
  type Posicion,
} from './rejilla'

export type Alineacion = 'arriba' | 'abajo'
export type PiezaAlineada = PiezaEnLaRejilla & { alineacion: Alineacion }

export type GruposDeFilas = {
  // Las pistas de las filas dibujadas (`grid-template-rows`), con la del medio.
  filas: string
  // La última fila dibujada, con lo `extra`.
  ultimaDibujada: number
  // Dónde se dibuja una fila del diseño en ese grupo (una fila que ocupan los dos se dibuja en cada uno).
  filaDibujada: (fila: number, alineacion: Alineacion) => number
  // Qué fila del diseño es una dibujada; la pista del medio se lee como la primera de abajo.
  filaDelDiseno: (dibujada: number) => number
}

// Se queda con lo que sobra entre los dos grupos; sin sobrante mide 0.
const LO_QUE_SOBRA = 'minmax(0,1fr)'

// Las filas del diseño de cada grupo, en su orden: la ocupada va con quien la ocupa (con los dos, en los dos) y la vacía, con la siguiente ocupada (si ahí hay
// de los dos, arriba).
function filasDeCadaGrupo(piezas: readonly PiezaAlineada[]): Record<Alineacion, number[]> {
  const ocupa = { arriba: new Set<number>(), abajo: new Set<number>() }
  for (const p of piezas) {
    for (let f = p.posicion.fila; f < p.posicion.fila + p.alto; f++) ocupa[p.alineacion].add(f)
  }
  const filas: Record<Alineacion, number[]> = { arriba: [], abajo: [] }
  let vacias: number[] = []
  for (let f = 1; f <= ultimaFila(piezas); f++) {
    const arriba = ocupa.arriba.has(f)
    const abajo = ocupa.abajo.has(f)
    if (!arriba && !abajo) {
      vacias.push(f)
      continue
    }
    filas[arriba ? 'arriba' : 'abajo'].push(...vacias)
    vacias = []
    if (arriba) filas.arriba.push(f)
    if (abajo) filas.abajo.push(f)
  }
  return filas
}

// Los dos grupos de unas piezas; nulo si todas van del mismo lado (la rejilla de siempre). `extra` (el «+» del lienzo de un editor, debajo de la última) no
// decide si hay dos grupos: si los hay, cierra el de abajo.
export function gruposDeLasFilas(
  piezas: readonly PiezaAlineada[],
  extra: readonly PiezaEnLaRejilla[] = [],
): GruposDeFilas | null {
  const filas = filasDeCadaGrupo(piezas)
  const { arriba, abajo } = filas
  if (arriba.length === 0 || abajo.length === 0) return null
  const ultima = ultimaFila(piezas)
  // La fila dentro de su grupo (desde 1); una debajo de la última del diseño sigue debajo de la última del grupo.
  const enSuGrupo = (fila: number, a: Alineacion) => {
    const i = filas[a].indexOf(fila)
    return i >= 0 ? i + 1 : filas[a].length + Math.max(1, fila - ultima)
  }
  const deUnGrupo = (a: Alineacion, lista: readonly PiezaEnLaRejilla[]) =>
    lista.map((p) => ({
      ...p,
      posicion: { columna: p.posicion.columna, fila: enSuGrupo(p.posicion.fila, a) },
    }))
  const deArriba = deUnGrupo(
    'arriba',
    piezas.filter((p) => p.alineacion === 'arriba'),
  )
  const deAbajo = deUnGrupo('abajo', [...piezas.filter((p) => p.alineacion === 'abajo'), ...extra])
  // Las de abajo van después de las de arriba y la pista del medio.
  const antesDeAbajo = arriba.length + 1
  return {
    filas: `${pistasDeLasFilas(deArriba)} ${LO_QUE_SOBRA} ${pistasDeLasFilas(deAbajo)}`,
    ultimaDibujada: antesDeAbajo + ultimaFila(deAbajo),
    filaDibujada: (fila, a) => enSuGrupo(fila, a) + (a === 'abajo' ? antesDeAbajo : 0),
    filaDelDiseno: (dibujada) =>
      dibujada < antesDeAbajo
        ? (arriba[dibujada - 1] ?? 1)
        : (abajo[Math.max(0, dibujada - antesDeAbajo - 1)] ??
          ultima + dibujada - antesDeAbajo - abajo.length),
  }
}

// Una lista en orden de lectura con dos grupos (el del DOM y del `Tab`, en todo ancho): primero las de arriba y después las de abajo, cada grupo por fila y
// columna.
export function enOrdenDeLosGrupos<T>(
  lista: readonly T[],
  posicionDe: (x: T) => Posicion | undefined,
  alineacionDe: (x: T) => Alineacion,
): T[] {
  return (['arriba', 'abajo'] as const).flatMap((a) =>
    enOrdenDeLectura(
      lista.filter((x) => alineacionDe(x) === a),
      posicionDe,
    ),
  )
}

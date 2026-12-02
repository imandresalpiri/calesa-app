import { describe, expect, it } from 'vitest'
import { enOrdenDeLosGrupos, gruposDeLasFilas, type Alineacion, type PiezaAlineada } from './grupos'
import { sePisan } from './rejilla'

const pieza = (
  alineacion: Alineacion,
  fila: number,
  { columna = 1, ancho = 12, alto = 1 }: { columna?: number; ancho?: number; alto?: number } = {},
): PiezaAlineada => ({ posicion: { columna, fila }, ancho, alto, alineacion })

// Las piezas en las filas en que se dibujan.
const dibujadas = (piezas: readonly PiezaAlineada[]) => {
  const g = gruposDeLasFilas(piezas)
  return piezas.map((p) => ({
    ...p,
    posicion: {
      columna: p.posicion.columna,
      fila: g?.filaDibujada(p.posicion.fila, p.alineacion) ?? 0,
    },
  }))
}

describe('los dos grupos de filas de una rejilla libre', () => {
  it('con todas del mismo lado, o sin piezas, no hay dos grupos', () => {
    expect(gruposDeLasFilas([])).toBeNull()
    expect(gruposDeLasFilas([pieza('arriba', 1), pieza('arriba', 3)])).toBeNull()
    expect(gruposDeLasFilas([pieza('abajo', 1)], [pieza('arriba', 2)])).toBeNull()
  })

  it('las de arriba, la pista que se queda con lo que sobra y las de abajo', () => {
    const g = gruposDeLasFilas([pieza('arriba', 1), pieza('arriba', 2), pieza('abajo', 3)])
    expect(g?.filas).toBe('auto auto minmax(0,1fr) auto')
    expect(g?.ultimaDibujada).toBe(4)
    expect([g?.filaDibujada(1, 'arriba'), g?.filaDibujada(2, 'arriba')]).toEqual([1, 2])
    expect(g?.filaDibujada(3, 'abajo')).toBe(4)
  })

  it('una fila con piezas de los dos se dibuja en cada grupo, y la sección crece', () => {
    const g = gruposDeLasFilas([
      pieza('arriba', 1, { ancho: 6 }),
      pieza('abajo', 1, { columna: 7, ancho: 6 }),
    ])
    expect(g?.filas).toBe('auto minmax(0,1fr) auto')
    expect([g?.filaDibujada(1, 'arriba'), g?.filaDibujada(1, 'abajo')]).toEqual([1, 3])
    expect([1, 2, 3].map((f) => g?.filaDelDiseno(f))).toEqual([1, 1, 1])
  })

  it('la fila vacía va con el grupo de la siguiente ocupada; si ahí hay de los dos, arriba', () => {
    const conLaDeAbajo = gruposDeLasFilas([pieza('arriba', 1), pieza('abajo', 3)])
    expect(conLaDeAbajo?.filas).toBe('auto minmax(0,1fr) 2.5rem auto')
    expect(conLaDeAbajo?.filaDibujada(3, 'abajo')).toBe(4)
    const conLasDos = gruposDeLasFilas([
      pieza('arriba', 1),
      pieza('arriba', 3, { ancho: 6 }),
      pieza('abajo', 3, { columna: 7, ancho: 6 }),
    ])
    expect(conLasDos?.filas).toBe('auto 2.5rem auto minmax(0,1fr) auto')
  })

  it('una pieza de varias filas conserva las suyas, también si comparte alguna con el otro grupo', () => {
    const g = gruposDeLasFilas([
      pieza('arriba', 1, { ancho: 6, alto: 3 }),
      pieza('abajo', 2, { columna: 7, ancho: 6, alto: 3 }),
    ])
    expect(g?.filas).toBe('repeat(3,auto) minmax(0,1fr) repeat(3,auto)')
    expect([2, 3, 4].map((f) => g?.filaDibujada(f, 'abajo'))).toEqual([5, 6, 7])
  })

  it('una de abajo en una fila anterior a una de arriba se dibuja debajo', () => {
    const g = gruposDeLasFilas([pieza('abajo', 1), pieza('arriba', 2)])
    expect(g?.filaDibujada(1, 'abajo')).toBe(3)
    expect(g?.filaDibujada(2, 'arriba')).toBe(1)
  })
})

describe('los dos grupos: la fila dibujada, lo extra y el orden', () => {
  it('de la fila dibujada se vuelve a la del diseño; la del medio se lee como la primera de abajo', () => {
    const piezas = [
      pieza('abajo', 1),
      pieza('arriba', 2),
      pieza('arriba', 4),
      pieza('abajo', 6, { alto: 2 }),
    ]
    const g = gruposDeLasFilas(piezas)
    for (const p of piezas) {
      const dibujada = g?.filaDibujada(p.posicion.fila, p.alineacion) ?? 0
      expect(g?.filaDelDiseno(dibujada)).toBe(p.posicion.fila)
    }
    expect(g?.filas).toBe('auto 2.5rem auto minmax(0,1fr) auto 2.5rem auto auto')
    expect(g?.filaDelDiseno(4)).toBe(1)
  })

  it('lo `extra` cierra el grupo de abajo, en la fila que sigue a la última', () => {
    const g = gruposDeLasFilas([pieza('abajo', 1), pieza('arriba', 2)], [pieza('arriba', 3)])
    expect(g?.filas).toBe('auto minmax(0,1fr) auto auto')
    expect(g?.ultimaDibujada).toBe(4)
    expect(g?.filaDibujada(3, 'abajo')).toBe(4)
    expect(g?.filaDelDiseno(4)).toBe(3)
  })

  it('nada se encima: con cada reparto de seis piezas que no se pisan, dibujadas tampoco', () => {
    const lugares = [
      { columna: 1, fila: 1, ancho: 6, alto: 2 },
      { columna: 7, fila: 1, ancho: 6, alto: 1 },
      { columna: 7, fila: 2, ancho: 3, alto: 3 },
      { columna: 1, fila: 4, ancho: 4, alto: 1 },
      { columna: 10, fila: 3, ancho: 3, alto: 4 },
      { columna: 1, fila: 8, ancho: 12, alto: 1 },
    ]
    for (let reparto = 1; reparto < 2 ** lugares.length - 1; reparto++) {
      const piezas = dibujadas(
        lugares.map(({ fila, ...l }, i) => pieza((reparto >> i) & 1 ? 'abajo' : 'arriba', fila, l)),
      )
      const encimadas = piezas.flatMap((a, i) => piezas.slice(i + 1).filter((b) => sePisan(a, b)))
      expect(encimadas, String(reparto)).toEqual([])
      const hasta = (a: Alineacion) =>
        piezas.filter((p) => p.alineacion === a).map((p) => p.posicion.fila)
      expect(Math.max(...hasta('arriba')), String(reparto)).toBeLessThan(
        Math.min(...hasta('abajo')),
      )
    }
  })

  it('enOrdenDeLosGrupos: primero las de arriba y después las de abajo, cada grupo en orden de lectura', () => {
    const p = (id: string, alineacion: Alineacion, columna: number, fila: number) => ({
      id,
      ...pieza(alineacion, fila, { columna }),
    })
    const lista = [p('d', 'abajo', 1, 1), p('c', 'arriba', 1, 3), p('e', 'abajo', 1, 2)]
    const orden = enOrdenDeLosGrupos(
      [...lista, p('b', 'arriba', 7, 2), p('a', 'arriba', 1, 2)],
      (x) => x.posicion,
      (x) => x.alineacion,
    )
    expect(orden.map((x) => x.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
})

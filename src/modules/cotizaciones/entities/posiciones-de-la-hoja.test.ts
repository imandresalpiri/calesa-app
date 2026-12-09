import { describe, expect, it } from 'vitest'
import { hojaDesde, type HojaLista } from './hoja'
import { crudaDeLaHoja } from './hoja-de-prueba.soporte'
import { columnasDelItem } from './rejilla-de-la-hoja'
import {
  filaDibujada,
  piezasEnSuOrden,
  rejillaDeLasPiezas,
  rejillaDeLasSecciones,
  rejillaDeLosItems,
  repartoDibujado,
} from './posiciones-de-la-hoja'

const celda = (nodo: string, mas: Record<string, unknown> = {}) => ({
  tipo: 'celda',
  nodo,
  etiqueta: nodo.toUpperCase(),
  tipo_nodo: 'input',
  ajustes: false,
  ancho: 'completo',
  formato: 'usd',
  editable: true,
  ...mas,
})
const en = (columna: number, fila: number) => ({ posicion: { columna, fila } })
const seccion = (id: string, items: unknown[], mas: Record<string, unknown> = {}) => ({
  id,
  presentacion: 'principal',
  items,
  ...mas,
})

function hojaCon(secciones: unknown[]): HojaLista {
  const hoja = hojaDesde({ ...crudaDeLaHoja(), secciones }, { live: false })
  if (hoja?.estado !== 'lista') throw new Error('La hoja de prueba no se leyó.')
  return hoja
}
function seccionDe(h: HojaLista) {
  const s = h.secciones[0]
  if (s === undefined) throw new Error('La hoja de prueba no tiene secciones.')
  return s
}
const itemsDe = (h: HojaLista) => seccionDe(h).items

describe('rejillaDeLosItems: el corte de la pieza más exigente y las filas vacías', () => {
  it('una mitad, un hueco y una entera: desde `lg`, con la fila 2 vacía', () => {
    const h = hojaCon([
      seccion('s', [
        celda('a', { ancho: 'mitad', ...en(7, 1) }),
        celda('b', { ancho: 'completo', ...en(1, 3) }),
      ]),
    ])
    expect(rejillaDeLosItems(seccionDe(h))).toEqual({
      corte: 'lg',
      filas: 'auto 2.5rem auto',
      grupos: null,
    })
  })

  it('un tercio la lleva a `3xl`; todo entero, siempre', () => {
    const tercio = hojaCon([
      seccion('s', [celda('a', { ancho: 'tercio', ...en(1, 1) }), celda('b', en(1, 2))]),
    ])
    expect(rejillaDeLosItems(seccionDe(tercio))?.corte).toBe('3xl')
    const enteras = hojaCon([seccion('s', [celda('a', en(1, 1)), celda('b', en(1, 4))])])
    expect(rejillaDeLosItems(seccionDe(enteras))).toEqual({
      corte: 'siempre',
      filas: 'auto 2.5rem 2.5rem auto',
      grupos: null,
    })
  })

  it('una pieza alta ocupa sus filas; sin posición en alguna, o sin ítems, el flujo', () => {
    const alta = hojaCon([
      seccion('s', [celda('a', { ancho: 6, alto: 3, ...en(1, 1) }), celda('b', en(1, 5))]),
    ])
    expect(rejillaDeLosItems(seccionDe(alta))?.filas).toBe('repeat(3,auto) 2.5rem auto')
    const sinPosicion = hojaCon([seccion('s', [celda('a', en(1, 1)), celda('b')])])
    expect(rejillaDeLosItems(seccionDe(sinPosicion))).toBeNull()
    expect(rejillaDeLosItems({ presentacion: 'principal', items: [] })).toBeNull()
  })

  it('en una hoja en par, una sección con un ítem que va en dos dibuja en orden de lectura', () => {
    const h = hojaCon([
      seccion('s', [
        celda('a', { ancho: 'mitad', en_par: true, ...en(1, 1) }),
        celda('b', en(1, 2)),
      ]),
    ])
    expect(rejillaDeLosItems(seccionDe(h), { enPar: true })).toBeNull()
    expect(rejillaDeLosItems(seccionDe(h))?.corte).toBe('lg')
  })

  it('columnasDelItem: la celda con nombre o en número; lo demás, la fila si no dice', () => {
    const h = hojaCon([
      seccion('s', [
        celda('a', { ancho: 'tercio' }),
        celda('b', { ancho: 5 }),
        { tipo: 'subtotal', nodo: 'c', etiqueta: 'C', formato: 'usd' },
        { tipo: 'subtotal', nodo: 'd', etiqueta: 'D', formato: 'usd', ancho: 4 },
      ]),
    ])
    expect(itemsDe(h).map(columnasDelItem)).toEqual([4, 5, 12, 4])
  })
})

describe('la sección con piezas arriba y abajo: dos grupos de filas', () => {
  // `a` y `d` siguen a la sección (arriba), `b` y `c` van abajo; las filas 1 y 2 son de los dos lados.
  const items = [
    celda('d', { ancho: 6, ...en(7, 2) }),
    celda('b', { ancho: 6, alineacion: 'abajo', ...en(7, 1) }),
    celda('a', { ancho: 6, ...en(1, 1) }),
    celda('c', { ancho: 6, alineacion: 'abajo', ...en(1, 2) }),
  ]
  const nodos = (h: HojaLista, enPar = false) => {
    const s = seccionDe(h)
    const grupos = rejillaDeLosItems(s, { enPar })?.grupos ?? null
    return piezasEnSuOrden(s.items, s, grupos, (it) => it).map((it) =>
      it.tipo === 'total' || it.tipo === 'vehiculo' ? [] : [it.nodo, filaDibujada(it, s, grupos)],
    )
  }

  it('las de arriba, la pista que se queda con lo que sobra y las de abajo; y ése es su orden', () => {
    const h = hojaCon([seccion('s', items)])
    const s = seccionDe(h)
    const rejilla = rejillaDeLosItems(s)
    expect(rejilla).toMatchObject({
      corte: 'lg',
      filas: 'auto auto minmax(0,1fr) auto auto',
    })
    expect(repartoDibujado(s, s.items, rejilla?.grupos ?? null)).toBe('dos_grupos')
    expect(nodos(h)).toEqual([
      ['a', 1],
      ['d', 2],
      ['b', 4],
      ['c', 5],
    ])
  })

  it('con la sección abajo, las que no dicen su lado van abajo', () => {
    const h = hojaCon([
      seccion('s', [celda('a', en(1, 2)), celda('b', { alineacion: 'arriba', ...en(1, 1) })], {
        alineacion: 'abajo',
      }),
    ])
    expect(nodos(h)).toEqual([
      ['b', 1],
      ['a', 3],
    ])
  })

  it('todas del mismo lado, una por una, es la rejilla de siempre; en «Más opciones», también', () => {
    const abajo = { alineacion: 'abajo' }
    const todas = hojaCon([
      seccion('s', [celda('a', { ...abajo, ...en(1, 1) }), celda('b', { ...abajo, ...en(1, 2) })]),
    ])
    const s = seccionDe(todas)
    expect(rejillaDeLosItems(s)).toMatchObject({ filas: 'auto auto', grupos: null })
    expect(repartoDibujado(s, s.items, null)).toBe('abajo')
    expect(nodos(todas)).toEqual([
      ['a', undefined],
      ['b', undefined],
    ])
    const avanzada = hojaCon([seccion('s', items, { presentacion: 'avanzado', ...en(1, 1) })])
    expect(rejillaDeLosItems(seccionDe(avanzada))?.grupos).toBeNull()
  })

  it('sin rejilla (una hoja en par con un ítem en dos) no hay grupos: el orden de lectura y el lado de la sección', () => {
    const h = hojaCon([seccion('s', [...items, celda('e', { en_par: true, ...en(1, 5) })])])
    const s = seccionDe(h)
    expect(repartoDibujado(s, s.items, null)).toBe('arriba')
    expect(nodos(h, true).map(([nodo]) => nodo)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
})

describe('rejillaDeLasPiezas: lo de más suma filas, no el corte', () => {
  it('una mitad y el «+» del lienzo debajo de un hueco: el «+» no lleva la rejilla a siempre', () => {
    const mitad = {
      posicion: { columna: 1, fila: 1 },
      ancho: 6,
      alto: 1,
      alineacion: 'arriba',
    } as const
    const mas = { posicion: { columna: 1, fila: 3 }, ancho: 12, alto: 1 }
    expect(rejillaDeLasPiezas([mitad], [mas])).toEqual({
      corte: 'lg',
      filas: 'auto 2.5rem auto',
      grupos: null,
    })
    expect(rejillaDeLasPiezas([], [mas])).toBeNull()
  })
})

describe('rejillaDeLasSecciones: las principales y el bloque del avanzado', () => {
  const avanzada = seccion('x', [celda('x1')], { presentacion: 'avanzado', ...en(1, 1) })

  it('una «Automática» lleva la rejilla a `5xl`; el bloque, sin fila, debajo de la última', () => {
    const h = hojaCon([
      seccion('a', [celda('a1')], en(1, 1)),
      seccion('b', [celda('b1')], { ancho: 12, ...en(1, 3) }),
      avanzada,
    ])
    expect(rejillaDeLasSecciones(h.secciones, { hayBloque: true })).toEqual({
      corte: '5xl',
      filas: 'auto 2.5rem auto auto',
      filaDelBloque: 4,
    })
  })

  it('con su fila, el bloque llena un hueco; sin bloque que dibujar, el hueco queda', () => {
    const h = hojaCon([
      seccion('a', [celda('a1')], { ancho: 12, ...en(1, 1) }),
      seccion('b', [celda('b1')], { ancho: 4, ...en(1, 3) }),
    ])
    expect(rejillaDeLasSecciones(h.secciones, { avanzado: { fila: 2 }, hayBloque: true })).toEqual({
      corte: '3xl',
      filas: 'repeat(3,auto)',
      filaDelBloque: 2,
    })
    expect(rejillaDeLasSecciones(h.secciones, { avanzado: { fila: 2 }, hayBloque: false })).toEqual(
      { corte: '3xl', filas: 'auto 2.5rem auto', filaDelBloque: 2 },
    )
  })

  it('las avanzadas no cuentan; sin principales o sin posición en alguna, el flujo', () => {
    const h = hojaCon([seccion('a', [celda('a1')], { ancho: 12, ...en(1, 1) }), avanzada])
    expect(rejillaDeLasSecciones(h.secciones, { hayBloque: true })?.corte).toBe('siempre')
    expect(rejillaDeLasSecciones(hojaCon([avanzada]).secciones, { hayBloque: true })).toBeNull()
    const sinPosicion = hojaCon([
      seccion('a', [celda('a1')], en(1, 1)),
      seccion('b', [celda('b1')]),
    ])
    expect(rejillaDeLasSecciones(sinPosicion.secciones, { hayBloque: false })).toBeNull()
  })
})

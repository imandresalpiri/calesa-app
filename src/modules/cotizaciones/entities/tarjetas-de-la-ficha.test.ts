import { describe, expect, it } from 'vitest'
import {
  marcaDeLaTarjeta,
  ranuraAReservar,
  separarLaDestacada,
  tarjetasALaVista,
} from './tarjetas-de-la-ficha'

describe('tarjetasALaVista', () => {
  it('con diez o menos y sin otra página, ningún «Ver más»', () => {
    const filas = Array.from({ length: 10 }, (_, i) => ({ id: String(i) }))
    expect(tarjetasALaVista(filas, false)).toEqual({ filas, hayMas: false })
  })

  it('con la aprobada fijada fuera de las diez (once) corta a diez y dice que hay más', () => {
    const filas = Array.from({ length: 11 }, (_, i) => ({ id: String(i) }))
    const vista = tarjetasALaVista(filas, false)
    expect(vista.filas).toHaveLength(10)
    expect(vista.hayMas).toBe(true)
  })

  it('otra página dice que hay más aunque lleguen diez', () => {
    expect(tarjetasALaVista([{ id: 'a' }], true).hayMas).toBe(true)
  })

  it('no repite una cotización', () => {
    expect(tarjetasALaVista([{ id: 'a' }, { id: 'a' }, { id: 'b' }], false).filas).toEqual([
      { id: 'a' },
      { id: 'b' },
    ])
  })
})

const preventa = { id: 'p', clase: 'preventa', estado: 'activa', aprobada: false } as const

describe('marcaDeLaTarjeta', () => {
  it('«Final · Aprobada» si es las dos y cada una por su lado', () => {
    expect(marcaDeLaTarjeta({ ...preventa, clase: 'final', aprobada: true })).toEqual({
      final: true,
      texto: 'Final · Aprobada',
    })
    expect(marcaDeLaTarjeta({ ...preventa, clase: 'final' })).toEqual({
      final: true,
      texto: 'Final',
    })
    expect(marcaDeLaTarjeta({ ...preventa, aprobada: true })).toEqual({
      final: false,
      texto: 'Aprobada',
    })
  })

  it('ni una preventa cualquiera ni una final inválida llevan marca', () => {
    expect(marcaDeLaTarjeta(preventa)).toBeNull()
    expect(marcaDeLaTarjeta({ ...preventa, clase: 'final', estado: 'invalida' })).toBeNull()
  })
})

describe('separarLaDestacada', () => {
  const aprobada = { ...preventa, id: 'a', aprobada: true }
  const final = { ...preventa, id: 'f', clase: 'final' } as const

  it('la final gana a la aprobada aunque llegue después, y el resto conserva su orden', () => {
    const { destacada, resto } = separarLaDestacada([aprobada, preventa, final])
    expect(destacada?.id).toBe('f')
    expect(resto.map((f) => f.id)).toEqual(['a', 'p'])
  })

  it('sin final, la aprobada; sin ninguna de las dos, no hay ranura', () => {
    expect(separarLaDestacada([preventa, aprobada]).destacada?.id).toBe('a')
    const invalida = { ...final, estado: 'invalida' } as const
    expect(separarLaDestacada([preventa, invalida])).toEqual({
      destacada: null,
      resto: [preventa, invalida],
    })
  })
})

describe('ranuraAReservar', () => {
  it('sin aprobadas no reserva; la ranura va sola o con la fila; con dos finales, además la línea de las demás', () => {
    expect(ranuraAReservar([], true)).toBe('ninguna')
    expect(ranuraAReservar(['preventa'], false)).toBe('sola')
    expect(ranuraAReservar(['final'], true)).toBe('con-fila')
    expect(ranuraAReservar(['final', 'final', 'preventa'], true)).toBe('con-fila-y-finales')
  })
})

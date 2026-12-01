import { describe, expect, it } from 'vitest'
import {
  lugarLibre,
  opcionesDelLugar,
  pasoDeTeclado,
  primerLugarLibre,
  tamanoQueEntra,
  type Ocupante,
} from './lugar'

const en = (id: string, [columna, fila, ancho, alto = 1]: readonly number[]): Ocupante => ({
  id,
  lugar: { posicion: { columna: columna ?? 1, fila: fila ?? 1 }, ancho: ancho ?? 1, alto },
})

// Contacto a la izquierda (6 columnas), Clasificación a la derecha, Notas debajo de Contacto con 2 filas.
const OCUPANTES = [
  en('contacto', [1, 1, 6]),
  en('clasificacion', [7, 1, 6]),
  en('notas', [1, 2, 6, 2]),
]
const nombrar = (id: string) => `«${id}»`

describe('lugarLibre', () => {
  it('libre, pisa a otra (con su id) o se sale', () => {
    expect(lugarLibre(OCUPANTES, null, en('x', [7, 2, 6]).lugar)).toEqual({ ok: true })
    expect(lugarLibre(OCUPANTES, null, en('x', [4, 1, 6]).lugar)).toEqual({
      ok: false,
      motivo: 'pisa',
      con: 'contacto',
    })
    expect(lugarLibre(OCUPANTES, null, en('x', [9, 4, 6]).lugar)).toEqual({
      ok: false,
      motivo: 'se_sale',
    })
    expect(lugarLibre(OCUPANTES, null, en('x', [1, 200, 1, 2]).lugar).ok).toBe(false)
  })

  it('la pieza no se pisa con su propio lugar', () => {
    expect(lugarLibre(OCUPANTES, 'notas', en('notas', [1, 3, 6, 2]).lugar)).toEqual({ ok: true })
  })
})

describe('primerLugarLibre', () => {
  it('el primero en orden de lectura donde entra', () => {
    expect(primerLugarLibre(OCUPANTES, { ancho: 6, alto: 1 })).toEqual({ columna: 7, fila: 2 })
    expect(primerLugarLibre(OCUPANTES, { ancho: 12, alto: 1 })).toEqual({ columna: 1, fila: 4 })
    expect(primerLugarLibre(OCUPANTES, { ancho: 6, alto: 1 }, 5)).toEqual({ columna: 1, fila: 5 })
  })

  it('nulo si no queda lugar antes de la fila 200', () => {
    expect(primerLugarLibre([en('todo', [1, 1, 12, 200])], { ancho: 1, alto: 1 })).toBeNull()
  })
})

describe('tamanoQueEntra', () => {
  it('crece hasta toparse con la vecina, sin empujarla', () => {
    expect(tamanoQueEntra(OCUPANTES, 'contacto', { ancho: 9 }, 6)).toEqual({
      tamano: { ancho: 6, alto: 1 },
      tope: { lado: 'ancho', motivo: 'pisa', con: 'clasificacion' },
    })
    expect(tamanoQueEntra(OCUPANTES, 'clasificacion', { alto: 3 }, 6)).toEqual({
      tamano: { ancho: 6, alto: 3 },
      tope: null,
    })
  })

  it('el alto, hasta el máximo de quien la usa', () => {
    expect(tamanoQueEntra(OCUPANTES, 'clasificacion', { alto: 9 }, 6)).toEqual({
      tamano: { ancho: 6, alto: 6 },
      tope: { lado: 'alto', motivo: 'maximo' },
    })
  })

  it('achicar siempre entra; nulo si la pieza no está', () => {
    expect(tamanoQueEntra(OCUPANTES, 'notas', { alto: 1 }, 6)?.tamano).toEqual({
      ancho: 6,
      alto: 1,
    })
    expect(tamanoQueEntra(OCUPANTES, 'otra', { alto: 1 }, 6)).toBeNull()
  })
})

describe('pasoDeTeclado', () => {
  it('una celda a un lugar libre', () => {
    expect(pasoDeTeclado(OCUPANTES, 'notas', 'abajo')).toEqual({
      ok: true,
      posicion: { columna: 1, fila: 3 },
    })
  })

  it('no se mueve si pisa, se sale o está en el extremo', () => {
    expect(pasoDeTeclado(OCUPANTES, 'contacto', 'derecha')).toEqual({
      ok: false,
      motivo: 'pisa',
      con: 'clasificacion',
    })
    expect(pasoDeTeclado(OCUPANTES, 'clasificacion', 'derecha')).toEqual({
      ok: false,
      motivo: 'se_sale',
      destino: { columna: 8, fila: 1 },
    })
    expect(pasoDeTeclado(OCUPANTES, 'contacto', 'arriba')).toEqual({
      ok: false,
      motivo: 'extremo',
    })
    expect(pasoDeTeclado(OCUPANTES, 'otra', 'arriba')).toEqual({ ok: false, motivo: 'no_esta' })
  })
})

describe('opcionesDelLugar', () => {
  it('apaga lo que pisa o se sale, con su motivo', () => {
    const opciones = opcionesDelLugar(OCUPANTES, 'clasificacion', nombrar, 6)
    expect(opciones?.columna[0]).toEqual({ valor: 1, motivo: 'se pisa con «contacto»' })
    expect(opciones?.columna[7]).toEqual({ valor: 8, motivo: 'se sale de las 12 columnas' })
    expect(opciones?.columna[6]).toEqual({ valor: 7, motivo: null })
    expect(opciones?.alto.map((o) => o.valor)).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('las filas llegan a la siguiente a la última ocupada', () => {
    expect(opcionesDelLugar(OCUPANTES, 'notas', nombrar, 6)?.fila.map((o) => o.valor)).toEqual([
      1, 2, 3, 4,
    ])
    expect(opcionesDelLugar(OCUPANTES, 'otra', nombrar, 6)).toBeNull()
  })
})

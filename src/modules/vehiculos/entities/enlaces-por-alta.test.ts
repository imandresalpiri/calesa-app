import { describe, expect, it } from 'vitest'
import {
  MOTIVO_DE_ENLACES_POR_ALTA,
  ayudaDelPegado,
  leerEnlacesPorAlta,
  primerEnlace,
} from './enlaces-por-alta'

describe('leerEnlacesPorAlta', () => {
  it('acepta un entero de 1 a 20', () => {
    expect(leerEnlacesPorAlta('1')).toEqual({ ok: true, valor: 1 })
    expect(leerEnlacesPorAlta(' 20 ')).toEqual({ ok: true, valor: 20 })
    expect(leerEnlacesPorAlta('3')).toEqual({ ok: true, valor: 3 })
  })

  it('rechaza vacío, fuera de rango, decimales y letras', () => {
    for (const texto of ['', '0', '21', '2.5', 'a', '-1']) {
      expect(leerEnlacesPorAlta(texto)).toEqual({ ok: false, motivo: MOTIVO_DE_ENLACES_POR_ALTA })
    }
    expect(MOTIVO_DE_ENLACES_POR_ALTA).toBe('Escribe un número de 1 a 20.')
  })
})

describe('primerEnlace', () => {
  it('toma la primera línea con algo, recortada', () => {
    expect(primerEnlace('  12345678 \n')).toEqual({ texto: '12345678', habiaMas: false })
    expect(primerEnlace('\n\na\n\n')).toEqual({ texto: 'a', habiaMas: false })
  })

  it('avisa si había otra distinta; una repetida no cuenta', () => {
    expect(primerEnlace('a\nb')).toEqual({ texto: 'a', habiaMas: true })
    expect(primerEnlace('a\r\na')).toEqual({ texto: 'a', habiaMas: false })
  })

  it('vacío queda vacío', () => {
    expect(primerEnlace('  \n ')).toEqual({ texto: '', habiaMas: false })
  })
})

describe('ayudaDelPegado', () => {
  it('dice el tope', () => {
    expect(ayudaDelPegado(3)).toBe('Uno por línea, hasta 3.')
  })
})

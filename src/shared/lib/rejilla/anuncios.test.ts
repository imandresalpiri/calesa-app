import { describe, expect, it } from 'vitest'
import {
  anuncioDeLaMovida,
  enColumnas,
  enFilas,
  LA_ULTIMA_FILA,
  noEntra,
  porQueNoCambio,
  porQueNoSeMovio,
  textoDelLugar,
  textoDelTamano,
} from './anuncios'

const nombrar = (id: string) => `«${id}»`
const NOTAS = { nombre: '«Notas»', tamano: { ancho: 6, alto: 2 }, nombrar }

describe('los textos de la rejilla', () => {
  it('la marca, la movida y el tamaño', () => {
    expect(textoDelLugar({ columna: 7, fila: 2 })).toBe('Columna 7, fila 2')
    expect(anuncioDeLaMovida('«Contacto»', { columna: 7, fila: 1 })).toBe(
      'Moviste «Contacto» a la columna 7, fila 1.',
    )
    expect(textoDelTamano('«Notas»', { ancho: 1, alto: 2 })).toBe(
      '«Notas» mide 1 columna y 2 filas.',
    )
    expect([enColumnas(1), enColumnas(4), enFilas(1), enFilas(3)]).toEqual([
      '1 columna',
      '4 columnas',
      '1 fila',
      '3 filas',
    ])
  })

  it('lo que no entra: por el ancho o por la última fila', () => {
    expect(noEntra('«Notas»', { columna: 9, fila: 1 }, { ancho: 6, alto: 1 })).toBe(
      'No entra: «Notas» mide 6 columnas y desde la 9 quedan 4.',
    )
    expect(noEntra('«Notas»', { columna: 12, fila: 1 }, { ancho: 6, alto: 1 })).toBe(
      'No entra: «Notas» mide 6 columnas y desde la 12 queda 1.',
    )
    expect(noEntra('«Notas»', { columna: 1, fila: 200 }, { ancho: 6, alto: 2 })).toBe(
      LA_ULTIMA_FILA,
    )
  })

  it('por qué no se movió', () => {
    expect(porQueNoSeMovio(NOTAS, { ok: false, motivo: 'pisa', con: 'contacto' })).toBe(
      'No se movió: ahí está «contacto».',
    )
    expect(
      porQueNoSeMovio(NOTAS, { ok: false, motivo: 'se_sale', destino: { columna: 8, fila: 2 } }),
    ).toBe('No entra: «Notas» mide 6 columnas y desde la 8 quedan 5.')
    expect(porQueNoSeMovio(NOTAS, { ok: false, motivo: 'extremo' }, 'izquierda')).toBe(
      'Ya está en la primera columna.',
    )
    expect(porQueNoSeMovio(NOTAS, { ok: false, motivo: 'extremo' }, 'arriba')).toBe(
      'Ya está en la primera fila.',
    )
    expect(porQueNoSeMovio(NOTAS, { ok: false, motivo: 'no_esta' })).toBeNull()
  })

  it('por qué no cambió el tamaño', () => {
    expect(
      porQueNoCambio(NOTAS, { lado: 'ancho', motivo: 'pisa', con: 'clasificacion' }, 'ancho', 6),
    ).toBe('No crece: «clasificacion» está al lado.')
    expect(porQueNoCambio(NOTAS, { lado: 'alto', motivo: 'pisa', con: 'otros' }, 'alto', 6)).toBe(
      'No crece: «otros» está debajo.',
    )
    expect(porQueNoCambio(NOTAS, { lado: 'ancho', motivo: 'borde' }, 'ancho', 6)).toBe(
      'Ya ocupa hasta la columna 12.',
    )
    expect(porQueNoCambio(NOTAS, { lado: 'alto', motivo: 'maximo' }, 'alto', 6)).toBe(
      'Ya mide 6 filas.',
    )
    expect(porQueNoCambio(NOTAS, null, 'alto', 6)).toBe('Ya mide 2 filas.')
  })
})

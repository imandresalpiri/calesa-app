import { describe, expect, it } from 'vitest'
import { nombreDeSaludoEscrito, saludoDelMomento, textoDelSaludo } from './saludo'

describe('saludoDelMomento', () => {
  it.each([
    [4, 59, 'Buenas noches'],
    [5, 0, 'Buen día'],
    [11, 59, 'Buen día'],
    [12, 0, 'Buenas tardes'],
    [18, 59, 'Buenas tardes'],
    [19, 0, 'Buenas noches'],
    [0, 0, 'Buenas noches'],
  ])('a las %i:%i dice «%s»', (hora, minuto, saludo) => {
    expect(saludoDelMomento(new Date(2026, 11, 8, hora, minuto))).toBe(saludo)
  })
})

describe('textoDelSaludo', () => {
  it('con nombre va tras una coma; sin él, el saludo solo', () => {
    expect(textoDelSaludo('Buenas tardes', 'Andrés')).toBe('Buenas tardes, Andrés')
    expect(textoDelSaludo('Buen día', null)).toBe('Buen día')
  })
})

describe('nombreDeSaludoEscrito', () => {
  it('quita los espacios de más y corta en 20 caracteres', () => {
    expect(nombreDeSaludoEscrito('  Juan   Pablo ')).toBe('Juan Pablo')
    expect(nombreDeSaludoEscrito('abcdefghijklmnopqrstuvw')).toBe('abcdefghijklmnopqrst')
    expect(nombreDeSaludoEscrito('abcdefghijklmnopqrs tuv')).toBe('abcdefghijklmnopqrs')
  })

  it('vacío es sin elegir', () => {
    expect(nombreDeSaludoEscrito('   ')).toBeNull()
  })
})

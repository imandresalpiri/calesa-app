import { describe, expect, it } from 'vitest'
import { nombreDeSaludoDelPerfil } from './nombre-de-pila'
import { NOMBRES_DE_PILA } from './nombres-de-pila-comunes'

describe('nombreDeSaludoDelPerfil', () => {
  it.each([
    ['andreseduardorosasalpiri', 'Andres'],
    ['María José Pérez', 'María'],
    ['x', 'X'],
    ['  andrés rosas ', 'Andrés'],
    // Pegado y con tildes o en mayúsculas: se compara sin tildes y sale como se escribió, con mayúscula inicial.
    ['andréseduardorosas', 'Andrés'],
    ['MARIANELARODRIGUEZ', 'Marianela'],
    // Gana el prefijo más largo.
    ['maximilianorojas', 'Maximiliano'],
    // Junto a un nombre corto («mar», «sol», «yamil») están sus formas largas: no se cortan.
    ['marielenaquispe', 'Marielena'],
    ['solangegutierrez', 'Solange'],
    ['yamilethcondori', 'Yamileth'],
    ['marlonvillarroel', 'Marlon'],
    // Hasta 12 letras se toma la palabra entera, esté o no en la lista.
    ['Xiomaraluz', 'Xiomaraluz'],
  ])('«%s» → «%s»', (nombre, saludo) => {
    expect(nombreDeSaludoDelPerfil(nombre)).toBe(saludo)
  })

  it.each(['zzzzzzzzzzzzzzzz', '', '   '])('«%s» → sin nombre', (nombre) => {
    expect(nombreDeSaludoDelPerfil(nombre)).toBeNull()
  })

  it('la lista va en minúscula y sin tildes, con más de 300 nombres', () => {
    for (const nombre of NOMBRES_DE_PILA) {
      expect(nombre).toMatch(/^[a-z]+$/)
    }
    expect(NOMBRES_DE_PILA.size).toBeGreaterThan(300)
  })
})

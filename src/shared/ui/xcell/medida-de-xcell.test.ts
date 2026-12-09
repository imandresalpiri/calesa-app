import { describe, expect, it } from 'vitest'
import { finDeLaCifra, medirLaEdicion } from './medida-de-xcell'

describe('finDeLaCifra', () => {
  it('deja el final de la cifra donde terminaba en el botón', () => {
    // La celda termina en 400; el botón, en 340 con 8 de relleno: el texto termina en 332. La entrada (borde de 2) necesita 400 − 2 − 332 = 66.
    expect(finDeLaCifra(400, 340, 8)).toBe(66)
  })

  it('con otro borde', () => {
    expect(finDeLaCifra(400, 340, 8, 1)).toBe(67)
  })

  it('nunca es negativo', () => {
    expect(finDeLaCifra(100, 120, 0)).toBe(0)
  })
})

describe('medirLaEdicion', () => {
  it('fuera de una celda no mide', () => {
    expect(medirLaEdicion(document.createElement('button'))).toBeNull()
  })

  it('dentro de una celda: el relleno de la entrada y lo que ocupa la columna', () => {
    const raiz = document.createElement('div')
    raiz.setAttribute('data-xcell', '')
    const boton = document.createElement('button')
    boton.style.paddingRight = '8px'
    boton.style.marginInlineStart = '4px'
    raiz.append(boton)
    document.body.append(raiz)
    raiz.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, y: 0, width: 400, height: 56 })
    boton.getBoundingClientRect = () => DOMRect.fromRect({ x: 240, y: 8, width: 100, height: 40 })
    expect(medirLaEdicion(boton)).toEqual({ fin: 66, columna: 104 })
    raiz.remove()
  })
})

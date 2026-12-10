import { describe, expect, it } from 'vitest'
import { corrimientoParaVer, desplazamientoDeLaRueda, destinoEnLaFila } from './fila'

describe('destinoEnLaFila', () => {
  it('las flechas pasan a la vecina sin dar la vuelta; Inicio y Fin, a los extremos', () => {
    expect(destinoEnLaFila('ArrowRight', 1, 4)).toBe(2)
    expect(destinoEnLaFila('ArrowLeft', 1, 4)).toBe(0)
    expect(destinoEnLaFila('ArrowRight', 3, 4)).toBe(3)
    expect(destinoEnLaFila('ArrowLeft', 0, 4)).toBe(0)
    expect(destinoEnLaFila('Home', 2, 4)).toBe(0)
    expect(destinoEnLaFila('End', 0, 4)).toBe(3)
  })

  it('las demás teclas (y una fila vacía) no son de la fila', () => {
    expect(destinoEnLaFila('Enter', 1, 4)).toBeNull()
    expect(destinoEnLaFila('ArrowDown', 1, 4)).toBeNull()
    expect(destinoEnLaFila('ArrowRight', 0, 0)).toBeNull()
  })
})

describe('desplazamientoDeLaRueda', () => {
  const rueda = { deltaX: 0, deltaY: 100, deltaMode: 0, ctrlKey: false }
  const enElMedio = { scrollLeft: 200, clientWidth: 500, scrollWidth: 1500 }

  it('un giro vertical corre la fila de lado, en píxeles, líneas o páginas', () => {
    expect(desplazamientoDeLaRueda(rueda, enElMedio)).toBe(100)
    expect(desplazamientoDeLaRueda({ ...rueda, deltaY: -100 }, enElMedio)).toBe(-100)
    expect(desplazamientoDeLaRueda({ ...rueda, deltaY: 3, deltaMode: 1 }, enElMedio)).toBe(48)
    expect(desplazamientoDeLaRueda({ ...rueda, deltaY: 1, deltaMode: 2 }, enElMedio)).toBe(500)
  })

  it('en cada extremo, hacia afuera, el giro sigue siendo de la página', () => {
    const alPrincipio = { ...enElMedio, scrollLeft: 0 }
    const alFinal = { ...enElMedio, scrollLeft: 999.5 }
    expect(desplazamientoDeLaRueda({ ...rueda, deltaY: -100 }, alPrincipio)).toBeNull()
    expect(desplazamientoDeLaRueda(rueda, alPrincipio)).toBe(100)
    expect(desplazamientoDeLaRueda(rueda, alFinal)).toBeNull()
    expect(desplazamientoDeLaRueda({ ...rueda, deltaY: -100 }, alFinal)).toBe(-100)
  })

  it('sin desborde, de lado o con Ctrl no toca nada', () => {
    const sinDesborde = { scrollLeft: 0, clientWidth: 500, scrollWidth: 500 }
    expect(desplazamientoDeLaRueda(rueda, sinDesborde)).toBeNull()
    expect(desplazamientoDeLaRueda({ ...rueda, deltaX: 120 }, enElMedio)).toBeNull()
    expect(desplazamientoDeLaRueda({ ...rueda, ctrlKey: true }, enElMedio)).toBeNull()
    expect(desplazamientoDeLaRueda({ ...rueda, deltaY: 0 }, enElMedio)).toBeNull()
  })
})

describe('corrimientoParaVer', () => {
  const caja = { left: 100, right: 600 }

  it('no mueve lo que ya se ve', () => {
    expect(corrimientoParaVer(caja, { left: 200, right: 380 }, 40)).toBe(0)
  })

  it('corre lo justo hacia el lado que falta, con el margen', () => {
    expect(corrimientoParaVer(caja, { left: 500, right: 680 })).toBe(80)
    expect(corrimientoParaVer(caja, { left: 500, right: 680 }, 40)).toBe(120)
    expect(corrimientoParaVer(caja, { left: 50, right: 230 }, 40)).toBe(-90)
  })

  it('una tarjeta más ancha que la caja muestra su comienzo', () => {
    expect(corrimientoParaVer(caja, { left: 150, right: 900 })).toBe(50)
  })
})

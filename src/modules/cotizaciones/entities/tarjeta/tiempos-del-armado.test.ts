import { describe, expect, it } from 'vitest'
import { cabeceraDeTiempos, conTiempo, pasosDelArmado } from './tiempos-del-armado'

describe('tiempos del armado', () => {
  it('la cabecera va en el orden anotado, en ms enteros', () => {
    expect(cabeceraDeTiempos({ huella: 12.4, hoja: 80.6, webp: 0 })).toBe(
      'huella;dur=12, hoja;dur=81, webp;dur=0',
    )
    expect(cabeceraDeTiempos({})).toBe('')
  })

  it('conTiempo anota el paso aunque falle, y sin anotar sólo corre', async () => {
    const { pasos, anotar } = pasosDelArmado()
    expect(await conTiempo(anotar, 'hoja', () => Promise.resolve(3))).toBe(3)
    await expect(conTiempo(anotar, 'webp', () => Promise.reject(new Error('x')))).rejects.toThrow(
      'x',
    )
    expect(Object.keys(pasos)).toEqual(['hoja', 'webp'])
    expect(await conTiempo(undefined, 'hoja', () => Promise.resolve('sola'))).toBe('sola')
  })

  it('un paso repetido suma', () => {
    const { pasos, anotar } = pasosDelArmado()
    anotar('dibujo', 10)
    anotar('dibujo', 5)
    expect(pasos).toEqual({ dibujo: 15 })
  })
})

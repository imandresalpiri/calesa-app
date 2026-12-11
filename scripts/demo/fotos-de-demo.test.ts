import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { dibujoDeDemo } from './fotos-de-demo.mjs'
import { vehiculosDeDemo } from './vehiculos-de-demo.mjs'

describe('las portadas de la demo', () => {
  it('cada vehículo de demo tiene un dibujo que sharp convierte en una imagen 4:3', async () => {
    for (const v of vehiculosDeDemo()) {
      const imagen = await sharp(Buffer.from(dibujoDeDemo(v.atributos))).metadata()
      expect([imagen.width, imagen.height]).toEqual([1280, 960])
    }
  })

  it('el dibujo cambia con el color y con la carrocería', () => {
    const base = dibujoDeDemo({ color: 'Rojo', carroceria: 'SUV' })
    expect(dibujoDeDemo({ color: 'Azul', carroceria: 'SUV' })).not.toBe(base)
    expect(dibujoDeDemo({ color: 'Rojo', carroceria: 'Pickup' })).not.toBe(base)
  })
})

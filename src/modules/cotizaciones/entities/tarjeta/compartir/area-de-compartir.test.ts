import { describe, expect, it } from 'vitest'
import { PROPORCION_DE_LA_TARJETA } from './area-de-compartir'

describe('PROPORCION_DE_LA_TARJETA', () => {
  it('es la de la tarjeta de 960 × 512', () => {
    expect(PROPORCION_DE_LA_TARJETA).toBe(960 / 512)
  })
})

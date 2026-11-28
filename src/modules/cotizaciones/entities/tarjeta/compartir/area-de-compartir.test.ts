import { describe, expect, it } from 'vitest'
import { PROPORCION_DE_LA_TARJETA, proporcionDelArea } from './area-de-compartir'

const HISTORIA = { ancho: 1080, alto: 1920 }

describe('proporcionDelArea', () => {
  it('la tarjeta, la de la tarjeta', () => {
    expect(proporcionDelArea({ tipo: 'tarjeta' }, { plantilla: HISTORIA, collage: HISTORIA })).toBe(
      PROPORCION_DE_LA_TARJETA,
    )
  })

  it('una plantilla de arte, la de su formato; sin medidas, la de la tarjeta', () => {
    expect(
      proporcionDelArea({ tipo: 'plantilla', id: 'a' }, { plantilla: HISTORIA, collage: null }),
    ).toBe(1080 / 1920)
    expect(
      proporcionDelArea({ tipo: 'plantilla', id: 'a' }, { plantilla: null, collage: null }),
    ).toBe(PROPORCION_DE_LA_TARJETA)
  })

  it('las fotos: con collage, su formato; sin él, la de la tarjeta', () => {
    expect(
      proporcionDelArea(
        { tipo: 'fotos' },
        { plantilla: null, collage: { ancho: 1080, alto: 1350 } },
      ),
    ).toBe(0.8)
    expect(proporcionDelArea({ tipo: 'fotos' }, { plantilla: null, collage: null })).toBe(
      PROPORCION_DE_LA_TARJETA,
    )
  })
})

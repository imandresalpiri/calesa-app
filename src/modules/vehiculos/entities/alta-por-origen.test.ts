import { describe, expect, it } from 'vitest'
import { altaDelOrigenDesde } from './alta-por-origen'

const ORIGEN = '0b8e2c1e-5a8f-4f37-9d2b-6c1f9a0e3d21'
const fila = (acomodo: unknown) => ({
  origen_id: ORIGEN,
  acomodo,
  acomodo_actualizado_en: '2026-12-01 22:47:43.123456+00',
  campo_activo: 'vin',
  campo_activo_actualizado_en: '2026-12-01 22:47:43.5+00',
  enlaces_por_alta: 3,
  enlaces_por_alta_actualizado_en: '2026-12-08 15:35:18.25+00',
})
const tarjeta = (campos: { clave: string; ancho: 'entera' }[]) => ({
  id: 'grupo-principales',
  titulo: null,
  nota: null,
  columna: 1,
  fila: 1,
  ancho: 6,
  alto: 1,
  campos,
})

describe('altaDelOrigenDesde', () => {
  it('nulo es el de fábrica y las versiones viajan como el texto de la base', () => {
    expect(altaDelOrigenDesde(fila(null))).toEqual({
      origenId: ORIGEN,
      acomodo: { estado: 'fabrica' },
      acomodoActualizadoEn: '2026-12-01 22:47:43.123456+00',
      campoActivo: 'vin',
      campoActivoActualizadoEn: '2026-12-01 22:47:43.5+00',
      enlacesPorAlta: 3,
      enlacesPorAltaActualizadoEn: '2026-12-08 15:35:18.25+00',
    })
  })

  it('unos enlaces por alta fuera de rango o ilegibles se leen como 1, sin descartar la fila', () => {
    for (const enlaces of [0, 21, 2.5, 'tres', null]) {
      expect(altaDelOrigenDesde({ ...fila(null), enlaces_por_alta: enlaces })?.enlacesPorAlta).toBe(
        1,
      )
    }
  })

  it('un acomodo con el título es propio; sin el título, ilegible', () => {
    const propio = { version: 1, tarjetas: [tarjeta([{ clave: 'titulo', ancho: 'entera' }])] }
    expect(altaDelOrigenDesde(fila(propio))?.acomodo).toEqual({ estado: 'propio', acomodo: propio })
    const sinTitulo = { version: 1, tarjetas: [tarjeta([{ clave: 'marca', ancho: 'entera' }])] }
    expect(altaDelOrigenDesde(fila(sinTitulo))?.acomodo).toEqual({ estado: 'ilegible' })
    expect(altaDelOrigenDesde(fila({ version: 2 }))?.acomodo).toEqual({ estado: 'ilegible' })
  })

  it('una fila que no se entiende es nula', () => {
    expect(altaDelOrigenDesde(undefined)).toBeNull()
    expect(altaDelOrigenDesde({ origen_id: ORIGEN })).toBeNull()
    expect(
      altaDelOrigenDesde({ ...fila(null), enlaces_por_alta_actualizado_en: undefined }),
    ).toBeNull()
  })
})

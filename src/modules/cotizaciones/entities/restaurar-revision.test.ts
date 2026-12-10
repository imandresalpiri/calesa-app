import { describe, expect, it } from 'vitest'
import {
  avisoDeRestaurada,
  efectosDeRestaurarDesde,
  quedaIgual,
  rechazoDeRestaurar,
  REVISION_NO_RESTAURABLE,
} from './restaurar-revision'

const crudo = {
  actualizado_en: '2026-12-10T10:00:00.123456+00:00',
  ultima: 9,
  creada_en: '2026-12-01T10:00:00+00:00',
  cambios: [
    {
      nodo: 'flete',
      etiqueta: 'Flete',
      parte: 'inputs',
      de: 13,
      a: null,
      formato: 'usd',
      decimales: null,
    },
  ],
  variante: null,
  titulo: null,
  modo: null,
  notas: false,
  ver_total_bs: null,
  parcial: false,
}

describe('efectosDeRestaurarDesde', () => {
  it('lee la versión tal cual y los cambios', () => {
    const efectos = efectosDeRestaurarDesde(crudo)
    expect(efectos?.actualizadoEn).toBe('2026-12-10T10:00:00.123456+00:00')
    expect(efectos?.cambios[0]).toMatchObject({ de: 13, a: null, decimales: undefined })
  })

  it('rechaza lo que no es lo que promete', () => {
    expect(efectosDeRestaurarDesde({ ...crudo, ultima: 'x' })).toBeNull()
    expect(efectosDeRestaurarDesde(null)).toBeNull()
  })
})

describe('quedaIgual', () => {
  const vacio = efectosDeRestaurarDesde({ ...crudo, cambios: [] })

  it('sin nada distinto, queda igual', () => {
    expect(vacio && quedaIgual(vacio)).toBe(true)
  })

  it.each([
    ['las notas', { notas: true }],
    ['«Ver total Bs»', { verTotalBs: false }],
    ['el título', { titulo: { de: 'a', a: 'b' } }],
    ['lo que no se ve', { parcial: true }],
  ])('si cambia %s, no', (_, cambio) => {
    expect(vacio && quedaIgual({ ...vacio, ...cambio })).toBe(false)
  })
})

describe('avisoDeRestaurada', () => {
  it('dice lo que pasó', () => {
    expect(avisoDeRestaurada({ sinCambios: false, parcial: false })).toBe('Revisión restaurada.')
    expect(avisoDeRestaurada({ sinCambios: false, parcial: true })).toBe(
      'Se restauró lo que puedes ver.',
    )
    expect(avisoDeRestaurada({ sinCambios: true, parcial: false })).toContain('no se cambió nada')
  })
})

describe('rechazoDeRestaurar', () => {
  it('lee la causa de su código y su hint', () => {
    expect(rechazoDeRestaurar({ code: '22023', hint: 'revision_no_restaurable' })).toEqual({
      causa: 'revision_no_restaurable',
      mensaje: REVISION_NO_RESTAURABLE,
    })
    expect(rechazoDeRestaurar({ code: '23514', hint: 'final_bloqueada' })?.causa).toBe(
      'final_bloqueada',
    )
  })

  it('lo demás no es suyo', () => {
    expect(rechazoDeRestaurar({ code: '42501', hint: null })).toBeNull()
    expect(rechazoDeRestaurar({ code: '23514', hint: 'revision' })).toBeNull()
  })
})

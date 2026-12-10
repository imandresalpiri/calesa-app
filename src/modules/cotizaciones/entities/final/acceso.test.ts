import { describe, expect, it } from 'vitest'
import type { Permisos } from '@/shared/lib/permisos'
import { puedeMarcarFinales, puedeMarcarLaFinal, puedeQuitarLaFinal } from './acceso'

const ORIGEN = '11111111-1111-4111-8111-111111111111'
const OTRO_ORIGEN = '22222222-2222-4222-8222-222222222222'

const con = (clave: string, origenId: string | null = null): Permisos =>
  [{ clave, origenId, alcance: 'todos' as const }] as Permisos

const preventa = { clase: 'preventa' as const, origenId: ORIGEN }

describe('puedeMarcarLaFinal', () => {
  it('una preventa, con la clave de su origen o de todos', () => {
    expect(puedeMarcarLaFinal(preventa, con('cotizaciones.final.gestionar', ORIGEN))).toBe(true)
    expect(puedeMarcarLaFinal(preventa, con('cotizaciones.final.gestionar'))).toBe(true)
  })

  it('una final no', () => {
    expect(
      puedeMarcarLaFinal({ ...preventa, clase: 'final' }, con('cotizaciones.final.gestionar')),
    ).toBe(false)
  })

  it('con la clave de otro origen, o sin ella, no', () => {
    expect(puedeMarcarLaFinal(preventa, con('cotizaciones.final.gestionar', OTRO_ORIGEN))).toBe(
      false,
    )
    expect(puedeMarcarLaFinal(preventa, con('cotizaciones.editar'))).toBe(false)
    expect(puedeMarcarLaFinal(preventa, [])).toBe(false)
  })
})

describe('puedeQuitarLaFinal', () => {
  const final = { ...preventa, clase: 'final' as const }

  it('una final, con la clave de su origen o de todos', () => {
    expect(puedeQuitarLaFinal(final, con('cotizaciones.final.gestionar', ORIGEN))).toBe(true)
    expect(puedeQuitarLaFinal(final, con('cotizaciones.final.gestionar'))).toBe(true)
  })

  it('una preventa, otro origen o sin la clave, no', () => {
    expect(puedeQuitarLaFinal(preventa, con('cotizaciones.final.gestionar'))).toBe(false)
    expect(puedeQuitarLaFinal(final, con('cotizaciones.final.gestionar', OTRO_ORIGEN))).toBe(false)
    expect(puedeQuitarLaFinal(final, con('cotizaciones.editar'))).toBe(false)
  })
})

describe('puedeMarcarFinales', () => {
  it('con la clave en algún origen sí; sin ella no', () => {
    expect(puedeMarcarFinales(con('cotizaciones.final.gestionar', OTRO_ORIGEN))).toBe(true)
    expect(puedeMarcarFinales(con('cotizaciones.moderar'))).toBe(false)
    expect(puedeMarcarFinales([])).toBe(false)
  })
})

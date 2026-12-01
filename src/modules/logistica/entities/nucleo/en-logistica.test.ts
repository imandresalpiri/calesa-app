import { describe, expect, it } from 'vitest'
import { estaEnLogistica } from './en-logistica'

const FASES = [
  { id: 'en-camino', esLogistica: true },
  { id: 'vitrina', esLogistica: false },
]

const vehiculo = {
  tipo: 'vehiculo' as const,
  faseId: 'en-camino',
  situacion: 'fase' as const,
}

describe('estaEnLogistica', () => {
  it('un vehículo en una fase de logística, sí', () => {
    expect(estaEnLogistica(vehiculo, FASES)).toBe(true)
    expect(estaEnLogistica({ ...vehiculo, situacion: 'sin_resolver' }, FASES)).toBe(true)
  })

  it('un ítem de repuesto, no', () => {
    expect(estaEnLogistica({ ...vehiculo, tipo: 'repuesto' }, FASES)).toBe(false)
  })

  it('sin fase («Sin fase» no es una fase de logística), no', () => {
    expect(estaEnLogistica({ ...vehiculo, faseId: null }, FASES)).toBe(false)
  })

  it('una subasta no ganada, no', () => {
    expect(estaEnLogistica({ ...vehiculo, situacion: 'no_ganada' }, FASES)).toBe(false)
  })

  it('una fase sin es_logistica o que no está en el flujo, no', () => {
    expect(estaEnLogistica({ ...vehiculo, faseId: 'vitrina' }, FASES)).toBe(false)
    expect(estaEnLogistica({ ...vehiculo, faseId: 'de-otro-flujo' }, FASES)).toBe(false)
  })

  it('sin el flujo leído, no', () => {
    expect(estaEnLogistica(vehiculo, null)).toBe(false)
  })
})

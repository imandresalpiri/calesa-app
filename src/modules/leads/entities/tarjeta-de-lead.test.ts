import { describe, expect, it } from 'vitest'
import {
  chipDelDueno,
  datosDeTarjetaDesde,
  diasSinContacto,
  haceCuantoSeLeContacto,
  inicialesDe,
  resumenDeContacto,
  textoDeOportunidades,
  urgenciaDeContacto,
} from './tarjeta-de-lead'

const AHORA = new Date('2026-11-30T15:00:00Z')
const ZONA = 'America/La_Paz'
const hace = (dias: number, horas = 0) =>
  new Date(AHORA.getTime() - (dias * 24 + horas) * 3_600_000).toISOString()

describe('días sin contacto', () => {
  it('cuenta días completos desde el último seguimiento', () => {
    expect(diasSinContacto(hace(21), AHORA)).toBe(21)
    expect(diasSinContacto(hace(21, 23), AHORA)).toBe(21)
    expect(diasSinContacto(hace(1), AHORA)).toBe(1)
    expect(diasSinContacto(hace(0, 5), AHORA)).toBe(0)
  })

  it('sin seguimientos o con una fecha ilegible, nunca contactado (nulo)', () => {
    expect(diasSinContacto(null, AHORA)).toBeNull()
    expect(diasSinContacto('no es una fecha', AHORA)).toBeNull()
  })

  it('un seguimiento en el futuro cuenta cero días', () => {
    expect(diasSinContacto(hace(-2), AHORA)).toBe(0)
  })

  it('lo dice con número y texto, o «Nunca contactado» sin número', () => {
    expect(resumenDeContacto(21)).toEqual({ numero: '21', texto: 'días sin contacto' })
    expect(resumenDeContacto(1)).toEqual({ numero: '1', texto: 'día sin contacto' })
    expect(resumenDeContacto(0)).toEqual({ numero: '0', texto: 'días sin contacto' })
    expect(resumenDeContacto(null)).toEqual({ numero: null, texto: 'Nunca contactado' })
  })

  it('«hace N días» desde un día; antes, lo relativo de siempre', () => {
    expect(haceCuantoSeLeContacto(hace(21), { ahora: AHORA, zona: ZONA })).toBe('hace 21 días')
    expect(haceCuantoSeLeContacto(hace(1), { ahora: AHORA, zona: ZONA })).toBe('hace 1 día')
    expect(haceCuantoSeLeContacto(hace(0, 3), { ahora: AHORA, zona: ZONA })).toMatch(/hace 3 horas/)
  })
})

describe('urgencia', () => {
  it('nunca contactado o 14 días o más es alta; 7 a 13, media; menos, baja', () => {
    expect(urgenciaDeContacto(null)).toBe('alta')
    expect(urgenciaDeContacto(14)).toBe('alta')
    expect(urgenciaDeContacto(13)).toBe('media')
    expect(urgenciaDeContacto(7)).toBe('media')
    expect(urgenciaDeContacto(6)).toBe('baja')
    expect(urgenciaDeContacto(0)).toBe('baja')
  })
})

describe('oportunidades abiertas', () => {
  it('dice sin, una, varias y el tope «9+»', () => {
    expect(textoDeOportunidades(0)).toBe('Sin oportunidades')
    expect(textoDeOportunidades(1)).toBe('1 oportunidad')
    expect(textoDeOportunidades(2)).toBe('2 oportunidades')
    expect(textoDeOportunidades(9)).toBe('9 oportunidades')
    expect(textoDeOportunidades(10)).toBe('9+ oportunidades')
    expect(textoDeOportunidades(500)).toBe('9+ oportunidades')
  })

  it('sin dato no dice nada', () => {
    expect(textoDeOportunidades(null)).toBeNull()
  })
})

describe('quien tiene el lead', () => {
  it('las iniciales son las de las dos primeras palabras, en mayúscula', () => {
    expect(inicialesDe('Pablo Ríos Vega')).toBe('PR')
    expect(inicialesDe('  ana  ')).toBe('A')
    expect(inicialesDe('')).toBe('')
    expect(inicialesDe('Ñandú Gómez')).toBe('ÑG')
  })

  it('«Yo» si es quien mira, sus iniciales si no, nada si no se sabe', () => {
    const base = { duenoId: 'otro', duenoNombre: 'Pablo Ríos', usuarioId: 'yo' }
    expect(chipDelDueno(base)).toEqual({ texto: 'PR', nombre: 'De Pablo Ríos' })
    expect(chipDelDueno({ ...base, duenoId: 'yo' })).toEqual({ texto: 'Yo', nombre: 'Es tuyo' })
    expect(chipDelDueno({ ...base, duenoId: null })).toBeNull()
    expect(chipDelDueno({ ...base, duenoNombre: null })).toBeNull()
  })
})

describe('lo que trae la base por página', () => {
  const id = '3f2b1c9e-6a4d-4e8b-9c1a-2d7e5f0a8b13'

  it('arma un mapa por lead', () => {
    const mapa = datosDeTarjetaDesde([
      { lead_id: id, oportunidades_abiertas: 2, dueno_nombre: 'Ana' },
    ])
    expect(mapa.get(id)).toEqual({ oportunidadesAbiertas: 2, duenoNombre: 'Ana' })
  })

  it('una forma rota da un mapa vacío', () => {
    expect(datosDeTarjetaDesde({ lead_id: id }).size).toBe(0)
    expect(datosDeTarjetaDesde(null).size).toBe(0)
  })
})

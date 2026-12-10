import { describe, expect, it } from 'vitest'
import {
  chipDelDueno,
  datosDeTarjetaDesde,
  detalleDeContacto,
  diasSinContacto,
  haceCuantoSeLeContacto,
  inicialesDe,
  motivoParaNoAnotar,
  textoDeContacto,
  textoDeOportunidades,
  urgenciaDeContacto,
} from './tarjeta-de-lead'

const AHORA = new Date('2026-11-30T15:00:00Z')
const ZONA = 'America/La_Paz'
const hace = (dias: number, horas = 0) =>
  new Date(AHORA.getTime() - (dias * 24 + horas) * 3_600_000).toISOString()

const contexto = { ahora: AHORA, zona: ZONA }

describe('días sin contacto', () => {
  it('cuenta días de calendario en la zona de la empresa desde el último seguimiento', () => {
    expect(diasSinContacto(hace(21), contexto)).toBe(21)
    expect(diasSinContacto(hace(1), contexto)).toBe(1)
    expect(diasSinContacto(hace(0, 5), contexto)).toBe(0)
    // 12 horas antes de las 11:00 de La Paz es la noche anterior: ya es «ayer».
    expect(diasSinContacto(hace(0, 12), contexto)).toBe(1)
    // 03:00 UTC del 30 es el 29 en La Paz.
    expect(diasSinContacto('2026-11-30T03:00:00Z', contexto)).toBe(1)
  })

  it('sin seguimientos o con una fecha ilegible, nunca contactado (nulo)', () => {
    expect(diasSinContacto(null, contexto)).toBeNull()
    expect(diasSinContacto('no es una fecha', contexto)).toBeNull()
  })

  it('un seguimiento en el futuro cuenta cero días', () => {
    expect(diasSinContacto(hace(-2), contexto)).toBe(0)
  })

  it('el texto grande dice «Nunca contactado», «Hoy», «Ayer» o «Hace N días»', () => {
    expect(textoDeContacto(null)).toBe('Nunca contactado')
    expect(textoDeContacto(0)).toBe('Hoy')
    expect(textoDeContacto(1)).toBe('Ayer')
    expect(textoDeContacto(21)).toBe('Hace 21 días')
  })

  it('lo chico dice «sin seguimientos» o el tipo del último, en minúscula salvo los nombres propios', () => {
    expect(detalleDeContacto(null, null)).toBe('sin seguimientos')
    expect(detalleDeContacto(hace(1), 'Llamada')).toBe('llamada')
    expect(detalleDeContacto(hace(1), 'Visita en tienda')).toBe('visita en tienda')
    expect(detalleDeContacto(hace(1), 'WhatsApp')).toBe('WhatsApp')
    expect(detalleDeContacto(hace(1), 'SMS')).toBe('SMS')
    // Privado de otra persona: sólo cuándo.
    expect(detalleDeContacto(hace(1), null)).toBeNull()
  })

  it('«hace N días» desde un día; el mismo día, lo relativo de siempre', () => {
    expect(haceCuantoSeLeContacto(hace(21), contexto)).toBe('hace 21 días')
    expect(haceCuantoSeLeContacto(hace(1), contexto)).toBe('hace 1 día')
    expect(haceCuantoSeLeContacto(hace(0, 3), contexto)).toMatch(/hace 3 horas/)
  })
})

describe('anotar desde la tarjeta', () => {
  it('con la cartera y el permiso se puede; si no, dice por qué', () => {
    expect(motivoParaNoAnotar({ enCartera: true, puedeEditar: true })).toBeNull()
    expect(motivoParaNoAnotar({ enCartera: false, puedeEditar: true })).toMatch(/en tu cartera/)
    expect(motivoParaNoAnotar({ enCartera: false, puedeEditar: false })).toMatch(/en tu cartera/)
    expect(motivoParaNoAnotar({ enCartera: true, puedeEditar: false })).toMatch(/permiso/)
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
    expect(textoDeOportunidades(0)).toBe('Sin oportunidad')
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

  const oportunidad = '7c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f'
  const embudo = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d'
  const etapa = '9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f'
  const pista = {
    id: oportunidad,
    titulo: 'Hilux',
    embudo_id: embudo,
    embudo_nombre: 'Ventas',
    etapa_id: etapa,
    etapa_nombre: 'Cotizado',
  }

  it('arma un mapa por lead, sin pista', () => {
    const mapa = datosDeTarjetaDesde([
      {
        lead_id: id,
        oportunidades_abiertas: 0,
        dueno_nombre: 'Ana',
        pista: null,
        embudos_con_abierta: 0,
      },
    ])
    expect(mapa.get(id)).toEqual({
      oportunidadesAbiertas: 0,
      duenoNombre: 'Ana',
      pista: null,
      embudosConAbierta: 0,
    })
  })

  it('con pista, en camelCase', () => {
    const mapa = datosDeTarjetaDesde([
      {
        lead_id: id,
        oportunidades_abiertas: 2,
        dueno_nombre: 'Ana',
        pista,
        embudos_con_abierta: 2,
      },
    ])
    expect(mapa.get(id)).toEqual({
      oportunidadesAbiertas: 2,
      duenoNombre: 'Ana',
      pista: {
        id: oportunidad,
        titulo: 'Hilux',
        embudoId: embudo,
        embudoNombre: 'Ventas',
        etapaId: etapa,
        etapaNombre: 'Cotizado',
      },
      embudosConAbierta: 2,
    })
  })

  it('una pista rota se pierde sola y la fila se queda; sin conteo de embudos, 0', () => {
    const mapa = datosDeTarjetaDesde([
      {
        lead_id: id,
        oportunidades_abiertas: 1,
        dueno_nombre: 'Ana',
        pista: { ...pista, etapa_id: 'no-es-un-id' },
        embudos_con_abierta: null,
      },
    ])
    expect(mapa.get(id)).toMatchObject({
      oportunidadesAbiertas: 1,
      pista: null,
      embudosConAbierta: 0,
    })
  })

  it('una forma rota da un mapa vacío', () => {
    expect(datosDeTarjetaDesde({ lead_id: id }).size).toBe(0)
    expect(datosDeTarjetaDesde(null).size).toBe(0)
  })
})

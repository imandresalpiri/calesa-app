import { describe, expect, it } from 'vitest'
import { abreviaturaDeZona } from '@/shared/lib/fechas'
import {
  avisoALaVista,
  avisoDeLoQueFalta,
  avisosDeCompartir,
  type EntradaDeLosAvisos,
} from './avisos-de-compartir'

const PARA_ACTUALIZAR = {
  vehiculoId: '00000000-0000-4000-8000-000000000002',
  origenId: '00000000-0000-4000-8000-000000000001',
  entrada: '12345678',
  actualizadoEn: '2026-11-20T10:00:00Z',
  puedeConfigurar: false,
}

const NADA: EntradaDeLosAvisos = {
  situacion: {
    insignia: null,
    vencida: false,
    venceEl: '2026-12-31',
    subastaPasada: null,
    paraActualizar: null,
  },
  faltan: [],
  zonaDelCierre: 'America/New_York',
  zona: 'America/La_Paz',
  consultada: false,
}

const TODO: EntradaDeLosAvisos = {
  ...NADA,
  situacion: {
    insignia: 'Inválida',
    vencida: true,
    venceEl: '2026-11-20',
    subastaPasada: { cierre: '2026-11-25T15:00:00.000Z', situacion: 'Sin resolver' },
    paraActualizar: PARA_ACTUALIZAR,
  },
  faltan: ['el vehículo'],
}

describe('avisosDeCompartir', () => {
  it('sin nada que avisar, ninguno', () => {
    expect(avisosDeCompartir(NADA)).toEqual([])
  })

  it('en orden: inválida, subasta pasada, vencida y lo que falta', () => {
    const avisos = avisosDeCompartir(TODO)
    expect(avisos.map((a) => a.clave)).toEqual(['invalida', 'subasta', 'vencida', 'faltan'])
    expect(avisos.map((a) => a.texto)).toEqual([
      'Esta cotización está marcada como inválida.',
      `La subasta de este vehículo cerró el 25 nov 2026, 10:00 ${abreviaturaDeZona('2026-11-25T15:00:00.000Z', { zona: 'America/New_York' })}. Situación: Sin resolver.`,
      'Esta cotización venció el 20 nov 2026.',
      'A esta plantilla de arte le faltan datos: el vehículo.',
    ])
  })

  it('la reportada, con «Compartir igual»', () => {
    const [aviso] = avisosDeCompartir({
      ...NADA,
      situacion: { ...NADA.situacion, insignia: 'Reportada' },
    })
    expect(aviso).toEqual({
      clave: 'reportada',
      texto: 'Esta cotización tiene reportes.',
      acciones: [{ tipo: 'compartir_igual', etiqueta: 'Compartir igual' }],
    })
  })

  it('la subasta ofrece actualizar sólo con con qué, y no otra vez tras consultar', () => {
    const subasta = (e: EntradaDeLosAvisos) =>
      avisosDeCompartir(e).find((a) => a.clave === 'subasta')
    expect(subasta(TODO)?.acciones.map((a) => a.tipo)).toEqual([
      'actualizar_datos',
      'compartir_igual',
    ])
    const sinCon = { ...TODO, situacion: { ...TODO.situacion, paraActualizar: null } }
    expect(subasta(sinCon)?.acciones.map((a) => a.tipo)).toEqual(['compartir_igual'])
    const consultada = subasta({ ...TODO, consultada: true })
    expect(consultada?.texto.startsWith('Consultada: la subasta sigue cerrada.')).toBe(true)
    expect(consultada?.acciones.map((a) => a.tipo)).toEqual(['compartir_igual'])
  })

  it('la subasta sin fecha ni situación', () => {
    const e = {
      ...NADA,
      situacion: { ...NADA.situacion, subastaPasada: { cierre: null, situacion: null } },
    }
    expect(avisosDeCompartir(e)[0]?.texto).toBe('La subasta de este vehículo ya cerró.')
  })

  it('a la plantilla que le faltan datos ofrece la tarjeta', () => {
    const [aviso] = avisosDeCompartir({ ...NADA, faltan: ['el lote'] })
    expect(aviso?.acciones.map((a) => a.tipo)).toEqual(['usar_la_tarjeta', 'compartir_igual'])
  })
})

describe('avisoDeLoQueFalta', () => {
  it('nombra hasta 5 y cuenta el resto', () => {
    expect(avisoDeLoQueFalta(['la foto 3', 'el VIN'])).toBe(
      'A esta plantilla de arte le faltan datos: la foto 3 y el VIN.',
    )
    expect(avisoDeLoQueFalta(['a', 'b', 'c', 'd', 'e', 'f', 'g'])).toBe(
      'A esta plantilla de arte le faltan datos: a, b, c, d, e y 2 más.',
    )
  })
})

describe('avisoALaVista', () => {
  it('«Compartir igual» pasa al siguiente', () => {
    const avisos = avisosDeCompartir(TODO)
    expect(avisoALaVista(avisos, new Set())?.clave).toBe('invalida')
    expect(avisoALaVista(avisos, new Set(['invalida', 'subasta']))?.clave).toBe('vencida')
    expect(avisoALaVista(avisos, new Set(['invalida', 'subasta', 'vencida', 'faltan']))).toBeNull()
  })
})

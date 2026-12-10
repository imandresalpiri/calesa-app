import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TAMANO_DE_RELACIONADOS } from '../entities/relacionados'

const llamadas: { funcion: string; args: unknown }[] = []
let respuesta: { data: unknown; error: unknown } = { data: null, error: null }
vi.mock('@/shared/lib/supabase/browser', () => ({
  createClient: () => ({
    rpc: (funcion: string, args: unknown) => {
      llamadas.push({ funcion, args })
      return Promise.resolve(respuesta)
    },
  }),
}))

import { buscarRelacionadosDelLead, leerPaginaDeVehiculosDelLead } from './relacionados.client'

const LEAD = '00000000-0000-4000-8000-0000000000c1'
const V = '00000000-0000-4000-8000-0000000000b1'
const O = '00000000-0000-4000-8000-0000000000a1'

const interesado = {
  id: V,
  numero: 9,
  titulo: 'Toyota Hilux',
  actualizado_en: '2026-11-14T10:00:00+00:00',
  origen_id: O,
  origen_nombre: 'USA',
  portada: null,
  situacion: 'sin_fase',
  fase: null,
  editable: false,
  creado_en: '2026-11-01T00:00:00+00:00',
  nota: null,
  por_nombre: null,
}
const vacio = { filas: [], leidos: 0, ocultos: 0 }

beforeEach(() => {
  llamadas.length = 0
  respuesta = { data: null, error: null }
})

describe('buscarRelacionadosDelLead: la lupa del bloque «Vehículos»', () => {
  it('pide el resumen con el texto y acota el conteo a 10: una ventana de 11 es «10+»', async () => {
    respuesta = {
      data: {
        puedo_actuar: true,
        vinculados: vacio,
        interesados: { filas: [interesado], leidos: 11, ocultos: 0 },
        cotizados: { ...vacio, ventana_llena: false },
      },
      error: null,
    }
    const leidos = await buscarRelacionadosDelLead({ leadId: LEAD, texto: 'hilux' })
    expect(llamadas).toEqual([
      {
        funcion: 'lead_relacionados',
        args: { p_lead: LEAD, p_primeros: 3, p_texto: 'hilux' },
      },
    ])
    expect(leidos.ok && leidos.data.grupos.interesado.conteo).toEqual({ n: 10, hayMas: true })
  })

  it('un texto corto no llega a la base', async () => {
    const leidos = await buscarRelacionadosDelLead({ leadId: LEAD, texto: 'h' })
    expect(llamadas).toEqual([])
    expect(leidos.ok).toBe(false)
  })

  it('un error o una forma rota son un error, no «nada encontrado»', async () => {
    respuesta = { data: null, error: { message: 'sin red', code: 'PGRST000' } }
    expect((await buscarRelacionadosDelLead({ leadId: LEAD, texto: 'hilux' })).ok).toBe(false)
    respuesta = { data: { puedo_actuar: true }, error: null }
    expect((await buscarRelacionadosDelLead({ leadId: LEAD, texto: 'hilux' })).ok).toBe(false)
  })
})

describe('leerPaginaDeVehiculosDelLead: «Ver todos» con y sin el término', () => {
  it('sin texto, la página de siempre; con texto, la misma con p_texto', async () => {
    respuesta = { data: { filas: [], cortada: false }, error: null }
    await leerPaginaDeVehiculosDelLead({ leadId: LEAD, tipo: 'interesado', cursor: null })
    await leerPaginaDeVehiculosDelLead({
      leadId: LEAD,
      tipo: 'interesado',
      cursor: null,
      texto: 'hilux',
    })
    expect(llamadas).toEqual([
      {
        funcion: 'lead_relacionados_pagina',
        args: { p_lead: LEAD, p_tipo: 'interesado', p_tamano: TAMANO_DE_RELACIONADOS },
      },
      {
        funcion: 'lead_relacionados_pagina',
        args: {
          p_lead: LEAD,
          p_tipo: 'interesado',
          p_tamano: TAMANO_DE_RELACIONADOS,
          p_texto: 'hilux',
        },
      },
    ])
  })

  it('un texto corto no llega a la base', async () => {
    const pagina = await leerPaginaDeVehiculosDelLead({
      leadId: LEAD,
      tipo: 'vinculado',
      cursor: null,
      texto: 'h',
    })
    expect(llamadas).toEqual([])
    expect(pagina.ok).toBe(false)
  })
})

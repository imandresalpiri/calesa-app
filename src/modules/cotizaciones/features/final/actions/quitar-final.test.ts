import { beforeEach, describe, expect, it, vi } from 'vitest'

const COTIZACION = '22222222-2222-4222-8222-222222222222'
const PERSONA = '55555555-5555-4555-8555-555555555555'
const ORIGEN = '11111111-1111-4111-8111-111111111111'

type Llamada = { nombre: string; args: unknown }

const h = vi.hoisted(() => ({
  permisos: [] as { clave: string; origen_id: string | null; alcance: 'propios' | 'todos' }[],
  llamadas: [] as Llamada[],
  respuesta: { data: null as unknown, error: null as unknown },
  cache: { revalidatePath: vi.fn(), revalidateTag: vi.fn() },
}))

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => h.cache)
vi.mock('@/shared/lib/supabase/server', () => ({
  createClient: () =>
    Promise.resolve({
      auth: { getClaims: () => Promise.resolve({ data: { claims: { sub: PERSONA } } }) },
      rpc: (nombre: string, args: unknown) => {
        if (nombre === 'mis_permisos') {
          return Promise.resolve({ data: h.permisos, error: null })
        }
        h.llamadas.push({ nombre, args })
        return Promise.resolve(h.respuesta)
      },
    }),
}))
// La escritura real (`infra/final/quitar.ts`, por `finalSupabase`) sobre el cliente simulado: se prueba también qué recibe la RPC.
vi.mock('../../../areas/final/composicion', async () => {
  const { finalSupabase } = await import('../../../infra/final/marcar')
  return { repositorioDeFinal: finalSupabase }
})

const { quitarFinal } = await import('./quitar-final')

const VERSION = '2026-12-10 11:21:18.123456+00'
const pedido = { id: COTIZACION, actualizadoEnEsperado: VERSION, motivo: '  Se cayó la venta  ' }

beforeEach(() => {
  h.permisos = [{ clave: 'cotizaciones.final.gestionar', origen_id: ORIGEN, alcance: 'todos' }]
  h.llamadas.length = 0
  h.respuesta = { data: null, error: null }
  h.cache.revalidatePath.mockClear()
})

describe('quitarFinal', () => {
  it('sin gestionar finales en ningún origen no llama a la base', async () => {
    h.permisos = [{ clave: 'cotizaciones.editar', origen_id: null, alcance: 'todos' }]
    const respuesta = await quitarFinal(pedido)
    expect(respuesta.data).toEqual({
      ok: false,
      error: { codigo: 'sin_permiso', mensaje: 'No tienes permiso para quitar la final.' },
    })
    expect(h.llamadas).toEqual([])
  })

  it('entra: llama a la RPC con la versión tal cual y el motivo sin espacios, devuelve lo que hizo y revalida', async () => {
    h.respuesta = {
      data: {
        restauradas: 2,
        no_restauradas: 1,
        comprobante_anulado: { id: PERSONA, serie: 'A', numero: 7 },
        lead_clase: 'prospecto',
        sin_anotacion: false,
        actualizado_en: '2026-12-10T11:22:00.000001+00:00',
      },
      error: null,
    }
    const respuesta = await quitarFinal(pedido)
    expect(h.llamadas).toEqual([
      {
        nombre: 'cotizacion_quitar_final',
        args: {
          p_cotizacion: COTIZACION,
          p_actualizado_en_esperado: VERSION,
          p_motivo: 'Se cayó la venta',
        },
      },
    ])
    expect(respuesta.data).toEqual({
      ok: true,
      data: {
        restauradas: 2,
        noRestauradas: 1,
        comprobanteAnulado: { id: PERSONA, serie: 'A', numero: 7 },
        leadClase: 'prospecto',
        sinAnotacion: false,
        actualizadoEn: '2026-12-10T11:22:00.000001+00:00',
      },
    })
    expect(h.cache.revalidatePath).toHaveBeenCalledWith('/cotizaciones', 'layout')
  })
})

describe('quitarFinal › lo que la base o el esquema rechazan', () => {
  it('un conflicto vuelve con el texto de la base y no revalida', async () => {
    h.respuesta = {
      data: null,
      error: { code: 'PT409', message: 'Ana cambió esta cotización hace un momento.' },
    }
    const respuesta = await quitarFinal(pedido)
    expect(respuesta.data).toEqual({
      ok: false,
      error: { codigo: 'conflicto', mensaje: 'Ana cambió esta cotización hace un momento.' },
    })
    expect(h.cache.revalidatePath).not.toHaveBeenCalled()
  })

  it('la que ya no es final vuelve con su causa', async () => {
    h.respuesta = {
      data: null,
      error: { code: '22023', message: 'Esta cotización ya no es la final.', hint: 'no_es_final' },
    }
    const respuesta = await quitarFinal(pedido)
    expect(respuesta.data).toEqual({
      ok: false,
      error: {
        codigo: 'regla',
        mensaje: 'Esta cotización ya no es la final.',
        causa: 'no_es_final',
      },
    })
  })

  it('una respuesta que no se lee no se da por buena', async () => {
    h.respuesta = { data: { restauradas: 'dos' }, error: null }
    const respuesta = await quitarFinal(pedido)
    expect(respuesta.data?.ok).toBe(false)
  })

  it('un motivo vacío o de más de 500 no llega a la base', async () => {
    for (const motivo of ['   ', 'x'.repeat(501)]) {
      const respuesta = await quitarFinal({ ...pedido, motivo })
      expect(respuesta.validationErrors).toBeTruthy()
    }
    expect(h.llamadas).toEqual([])
  })
})

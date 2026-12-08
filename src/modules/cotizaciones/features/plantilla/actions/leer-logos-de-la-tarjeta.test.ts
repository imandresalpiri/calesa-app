import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MOTIVO_SIN_PERMISO_DE_PLANTILLA } from '../../../entities/plantilla/escritura-de-la-plantilla'

const ORIGEN = '11111111-1111-4111-8111-111111111111'
const OTRO_ORIGEN = '44444444-4444-4444-8444-444444444444'
const PERSONA = '55555555-5555-4555-8555-555555555555'
const LOGOS = [{ id: 'principal', nombre: 'Principal', url: 'https://x/principal.png' }]

const h = vi.hoisted(() => ({
  permisos: [] as { clave: string; origen_id: string | null; alcance: 'propios' | 'todos' }[],
  lecturas: 0,
}))

vi.mock('server-only', () => ({}))
vi.mock('@/shared/lib/supabase/server', () => ({
  createClient: () =>
    Promise.resolve({
      auth: { getClaims: () => Promise.resolve({ data: { claims: { sub: PERSONA } } }) },
      rpc: (nombre: string) =>
        Promise.resolve(
          nombre === 'mis_permisos'
            ? { data: h.permisos, error: null }
            : { data: null, error: { message: `rpc inesperada: ${nombre}` } },
        ),
    }),
}))
vi.mock('../logos-para-elegir', () => ({
  leerLogosParaElegir: () => {
    h.lecturas += 1
    return Promise.resolve({ ok: true, data: LOGOS })
  },
}))

const { leerLogosDeLaTarjeta } = await import('./leer-logos-de-la-tarjeta')

const configura = (origenId: string) => [
  { clave: 'cotizaciones.configurar', origen_id: origenId, alcance: 'todos' as const },
]

beforeEach(() => {
  h.permisos = configura(ORIGEN)
  h.lecturas = 0
})

describe('leerLogosDeLaTarjeta', () => {
  it('sin cotizaciones.configurar, o con el de otro origen, no lee', async () => {
    for (const permisos of [[], configura(OTRO_ORIGEN)]) {
      h.permisos = permisos
      const respuesta = await leerLogosDeLaTarjeta({ origenId: ORIGEN })
      expect(respuesta.data).toEqual({
        ok: false,
        error: { codigo: 'sin_permiso', mensaje: MOTIVO_SIN_PERMISO_DE_PLANTILLA },
      })
    }
    expect(h.lecturas).toBe(0)
  })

  it('con permiso devuelve los logos tal cual', async () => {
    const respuesta = await leerLogosDeLaTarjeta({ origenId: ORIGEN })
    expect(respuesta.data).toEqual({ ok: true, data: LOGOS })
    expect(h.lecturas).toBe(1)
  })

  it('un origen que no es un id no llega a leer', async () => {
    const respuesta = await leerLogosDeLaTarjeta({ origenId: 'x' })
    expect(respuesta.data).toBeUndefined()
    expect(h.lecturas).toBe(0)
  })
})

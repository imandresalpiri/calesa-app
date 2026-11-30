import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Resultado } from '@/shared/lib/errores'

const PERSONA = '55555555-5555-4555-8555-555555555555'

type Pedido = {
  vista: string
  actualizadoEnEsperado: string
}

const h = vi.hoisted(() => ({
  permisos: [] as { clave: string; origen_id: string | null; alcance: 'propios' | 'todos' }[],
  pedidos: [] as Pedido[],
  respuesta: null as Resultado<{ actualizadoEn: string }> | null,
  cache: { revalidatePath: vi.fn(), revalidateTag: vi.fn() },
}))

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => h.cache)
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
vi.mock('../../../composicion', () => ({
  repositorioVistaDeCompartir: {
    guardar: (pedido: Pedido) => {
      h.pedidos.push(pedido)
      return Promise.resolve(h.respuesta)
    },
  },
}))

const { guardarVistaDeCompartir } = await import('./guardar-vista-de-compartir')

const pedido = {
  vista: 'texto' as const,
  actualizadoEnEsperado: '2026-11-30T05:00:00.000001+00:00',
}

beforeEach(() => {
  h.permisos = [{ clave: 'empresa.ajustes.gestionar', origen_id: null, alcance: 'todos' }]
  h.pedidos.length = 0
  h.respuesta = { ok: true, data: { actualizadoEn: '2026-11-30T06:00:00.000001+00:00' } }
  h.cache.revalidatePath.mockClear()
})

describe('guardarVistaDeCompartir', () => {
  it('sin empresa.ajustes.gestionar no llama a la base', async () => {
    h.permisos = [{ clave: 'empresa.tipos_cambio.gestionar', origen_id: null, alcance: 'todos' }]
    const respuesta = await guardarVistaDeCompartir(pedido)
    expect(respuesta.data).toEqual({
      ok: false,
      error: {
        codigo: 'sin_permiso',
        mensaje: 'Puedes ver los ajustes de la empresa, pero no tienes permiso para cambiarlos.',
      },
    })
    expect(h.pedidos).toEqual([])
    expect(h.cache.revalidatePath).not.toHaveBeenCalled()
  })

  it('con el permiso manda sólo la vista y la versión, y revalida Empresa', async () => {
    const respuesta = await guardarVistaDeCompartir({ ...pedido, otra: 'x' } as typeof pedido)
    expect(h.pedidos).toHaveLength(1)
    expect(h.pedidos[0]).toStrictEqual(pedido)
    expect(respuesta.data).toEqual(h.respuesta)
    expect(h.cache.revalidatePath).toHaveBeenCalledWith('/configuracion/empresa')
  })

  it('un conflicto de la base vuelve tal cual y no revalida', async () => {
    h.respuesta = {
      ok: false,
      error: { codigo: 'conflicto', mensaje: 'Ana cambió los ajustes de la empresa hace 3 min.' },
    }
    const respuesta = await guardarVistaDeCompartir(pedido)
    expect(respuesta.data).toEqual(h.respuesta)
    expect(h.cache.revalidatePath).not.toHaveBeenCalled()
  })

  it('una vista que no existe no llega al repositorio', async () => {
    const respuesta = await guardarVistaDeCompartir({
      ...pedido,
      vista: 'video',
    } as unknown as typeof pedido)
    expect(respuesta.validationErrors).toBeTruthy()
    expect(h.pedidos).toEqual([])
  })
})

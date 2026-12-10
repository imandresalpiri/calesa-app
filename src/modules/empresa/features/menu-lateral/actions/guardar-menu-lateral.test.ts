import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Resultado } from '@/shared/lib/errores'

const PERSONA = '55555555-5555-4555-8555-555555555555'
const VARIANTE = '0b6f6c1e-3a1d-4c55-9f43-2f6a4c1c9e10'

type Pedido = {
  logo: string | null
  mostrar: string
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
  repositorioDelMenuLateral: {
    guardar: (pedido: Pedido) => {
      h.pedidos.push(pedido)
      return Promise.resolve(h.respuesta)
    },
  },
}))

const { guardarMenuLateral } = await import('./guardar-menu-lateral')

const pedido = {
  logo: VARIANTE,
  mostrar: 'solo_logo' as const,
  actualizadoEnEsperado: '2026-12-10T05:00:00.000001+00:00',
}

beforeEach(() => {
  h.permisos = [{ clave: 'empresa.ajustes.gestionar', origen_id: null, alcance: 'todos' }]
  h.pedidos.length = 0
  h.respuesta = { ok: true, data: { actualizadoEn: '2026-12-10T06:00:00.000001+00:00' } }
  h.cache.revalidatePath.mockClear()
})

describe('guardarMenuLateral', () => {
  it('sin empresa.ajustes.gestionar no llama a la base', async () => {
    h.permisos = [{ clave: 'empresa.tipos_cambio.gestionar', origen_id: null, alcance: 'todos' }]
    const respuesta = await guardarMenuLateral(pedido)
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

  it('con el permiso manda el logo, lo que se muestra y la versión, y revalida el marco', async () => {
    const respuesta = await guardarMenuLateral({ ...pedido, otra: 'x' } as typeof pedido)
    expect(h.pedidos).toHaveLength(1)
    expect(h.pedidos[0]).toStrictEqual(pedido)
    expect(respuesta.data).toEqual(h.respuesta)
    expect(h.cache.revalidatePath).toHaveBeenCalledWith('/', 'layout')
  })

  it('el Principal (nulo) y «Para fondo oscuro» pasan; un conflicto vuelve tal cual y no revalida', async () => {
    await guardarMenuLateral({ ...pedido, logo: null })
    await guardarMenuLateral({ ...pedido, logo: 'oscuro' })
    expect(h.pedidos.map((p) => p.logo)).toEqual([null, 'oscuro'])
    h.cache.revalidatePath.mockClear()
    h.respuesta = {
      ok: false,
      error: { codigo: 'conflicto', mensaje: 'Ana cambió los ajustes de la empresa hace 3 min.' },
    }
    const respuesta = await guardarMenuLateral(pedido)
    expect(respuesta.data).toEqual(h.respuesta)
    expect(h.cache.revalidatePath).not.toHaveBeenCalled()
  })

  it('un logo o un «Mostrar» que no existen no llegan al repositorio', async () => {
    const conLogo = await guardarMenuLateral({ ...pedido, logo: 'principal' })
    const conMostrar = await guardarMenuLateral({
      ...pedido,
      mostrar: 'solo_icono',
    } as unknown as typeof pedido)
    expect(conLogo.validationErrors).toBeTruthy()
    expect(conMostrar.validationErrors).toBeTruthy()
    expect(h.pedidos).toEqual([])
  })
})

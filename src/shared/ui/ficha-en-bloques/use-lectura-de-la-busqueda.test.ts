import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fallo, ok, type Resultado } from '@/shared/lib/errores'
import { useLecturaDeLaBusqueda } from './use-lectura-de-la-busqueda'

afterEach(cleanup)

// Una lectura que responde cuando la prueba quiere.
function lecturaManual() {
  const pendientes = new Map<string, (r: Resultado<string[]>) => void>()
  const leer = vi.fn(
    (termino: string) =>
      new Promise<Resultado<string[]>>((resolver) => {
        pendientes.set(termino, resolver)
      }),
  )
  return {
    leer,
    responder: (termino: string, r: Resultado<string[]>) => pendientes.get(termino)?.(r),
  }
}

describe('useLecturaDeLaBusqueda', () => {
  it('sin término no lee', () => {
    const { leer } = lecturaManual()
    const { result } = renderHook(() => useLecturaDeLaBusqueda(null, leer))
    expect(result.current).toMatchObject({ estado: 'inactiva', datos: null })
    expect(leer).not.toHaveBeenCalled()
  })

  it('sólo cuenta la última respuesta: la de un término viejo que llega después se descarta', async () => {
    const { leer, responder } = lecturaManual()
    const { result, rerender } = renderHook(
      ({ termino }: { termino: string }) => useLecturaDeLaBusqueda(termino, leer),
      { initialProps: { termino: 'ab' } },
    )
    expect(result.current.estado).toBe('leyendo')
    rerender({ termino: 'abc' })
    await act(async () => {
      responder('abc', ok(['nuevo']))
      await Promise.resolve()
    })
    await waitFor(() => {
      expect(result.current).toMatchObject({ estado: 'lista', datos: ['nuevo'] })
    })
    await act(async () => {
      responder('ab', ok(['viejo']))
      await Promise.resolve()
    })
    expect(result.current.datos).toEqual(['nuevo'])
  })

  it('mientras lee otro término deja lo anterior (atenuado), y un fallo ofrece reintentar', async () => {
    const { leer, responder } = lecturaManual()
    const { result, rerender } = renderHook(
      ({ termino }: { termino: string }) => useLecturaDeLaBusqueda(termino, leer),
      { initialProps: { termino: 'ab' } },
    )
    await act(async () => {
      responder('ab', ok(['uno']))
      await Promise.resolve()
    })
    rerender({ termino: 'abc' })
    expect(result.current).toMatchObject({ estado: 'leyendo', datos: ['uno'] })
    await act(async () => {
      responder('abc', fallo('inesperado', 'Sin red'))
      await Promise.resolve()
    })
    await waitFor(() => {
      expect(result.current.estado).toBe('error')
    })
    act(() => {
      result.current.reintentar()
    })
    expect(result.current.estado).toBe('leyendo')
    expect(leer).toHaveBeenCalledTimes(3)
  })
})

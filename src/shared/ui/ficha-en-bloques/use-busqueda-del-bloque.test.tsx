import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useBusquedaDelBloque } from './use-busqueda-del-bloque'

const CLAVE = 'buscar_seguimientos'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function montar(url = '', escribe = true) {
  const cambios: UrlUpdateEvent[] = []
  const envoltorio = ({ children }: { children: ReactNode }) => (
    <NuqsTestingAdapter
      searchParams={url}
      onUrlUpdate={(evento) => {
        cambios.push(evento)
      }}
    >
      {children}
    </NuqsTestingAdapter>
  )
  const hook = renderHook(({ activa }) => useBusquedaDelBloque(CLAVE, activa), {
    wrapper: envoltorio,
    initialProps: { activa: escribe },
  })
  return { ...hook, cambios }
}

describe('useBusquedaDelBloque', () => {
  it('empieza cerrada y sin término; con el término en la URL, abierta y con él escrito', () => {
    expect(montar().result.current).toMatchObject({ abierta: false, termino: null, texto: '' })
    const conUrl = montar(`?${CLAVE}=nandu`)
    expect(conUrl.result.current).toMatchObject({ abierta: true, termino: 'nandu', texto: 'nandu' })
  })

  it('escribe la URL una vez, 300 ms después de la última tecla, y no con 1 carácter', async () => {
    vi.useFakeTimers()
    const { result, cambios } = montar()
    act(() => {
      result.current.abrir()
      result.current.alCambiar('a')
    })
    expect(result.current.corto).toBe(true)
    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(result.current.termino).toBeNull()
    act(() => {
      result.current.alCambiar('ab')
    })
    act(() => {
      vi.advanceTimersByTime(200)
      result.current.alCambiar('abc')
    })
    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(result.current.termino).toBeNull()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current.termino).toBe('abc')
    // La cola de nuqs escribe la URL con su propio temporizador.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200)
    })
    expect(cambios.map((c) => c.queryString)).toEqual([`?${CLAVE}=abc`])
  })

  it('cerrar quita el término en el momento y cierra la lupa', async () => {
    const { result, cambios } = montar(`?${CLAVE}=nandu`)
    act(() => {
      result.current.cerrar()
    })
    expect(result.current).toMatchObject({ abierta: false, termino: null, texto: '' })
    await waitFor(() => {
      expect(cambios.at(-1)?.queryString).toBe('')
    })
  })

  it('limpiar quita el término y deja la lupa abierta', () => {
    const { result } = montar(`?${CLAVE}=nandu`)
    act(() => {
      result.current.limpiar()
    })
    expect(result.current).toMatchObject({ abierta: true, termino: null, texto: '' })
  })

  it('borrar todo lo escrito no cierra una lupa abierta por la URL', () => {
    vi.useFakeTimers()
    const { result } = montar(`?${CLAVE}=nandu`)
    act(() => {
      result.current.alCambiar('')
    })
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(result.current).toMatchObject({ abierta: true, termino: null })
  })

  it('sin escribir (el drawer que la lleva se cierra), lo escrito a medias no llega a la URL', async () => {
    vi.useFakeTimers()
    const { result, cambios, rerender } = montar()
    act(() => {
      result.current.alCambiar('ab')
    })
    rerender({ activa: false })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600)
    })
    expect(result.current.termino).toBeNull()
    expect(cambios).toEqual([])
  })
})

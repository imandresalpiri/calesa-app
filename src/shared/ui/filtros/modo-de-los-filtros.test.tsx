import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { EsquemaDeFiltros } from '@/shared/lib/filtros'
import { FilterShell } from './filter-shell'

const ESQUEMA: EsquemaDeFiltros = {
  ordenable: true,
  busqueda: { clave: 'q', etiqueta: 'Buscar' },
  filtros: [{ tipo: 'booleano', clave: 'favoritos', etiqueta: 'Favoritos' }],
}

beforeAll(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
})
afterEach(cleanup)

function montar(url: string, esquema = ESQUEMA) {
  const alCambiarUrl = vi.fn<(evento: UrlUpdateEvent) => void>()
  render(
    <NuqsTestingAdapter searchParams={url} onUrlUpdate={alCambiarUrl} hasMemory>
      <FilterShell esquema={esquema}>
        <p>lista</p>
      </FilterShell>
    </NuqsTestingAdapter>,
  )
  return alCambiarUrl
}

const boton = (nombre: string) =>
  within(screen.getByRole('group', { name: 'Qué hacen los filtros' })).getByRole('button', {
    name: nombre,
  })

describe('el modo de los filtros', () => {
  it('por defecto filtra; «Ordenar» lo escribe en la URL, vuelve a la primera página y deja los filtros', async () => {
    const alCambiarUrl = montar('?favoritos=si&cursor=abc')
    expect(boton('Filtrar').getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(boton('Ordenar'))
    await waitFor(() => {
      expect(alCambiarUrl.mock.lastCall?.[0].searchParams.toString()).toBe(
        'favoritos=si&modo=ordenar',
      )
    })
    await waitFor(() => {
      expect(boton('Ordenar').getAttribute('aria-pressed')).toBe('true')
    })
  })

  it('el chip lo dice y quitarlo vuelve a filtrar sin soltar los filtros', async () => {
    const alCambiarUrl = montar('?favoritos=si&modo=ordenar')
    fireEvent.click(
      screen.getByRole('button', { name: 'Ordenando por 1 filtro: volver a filtrar' }),
    )
    await waitFor(() => {
      expect(alCambiarUrl.mock.lastCall?.[0].searchParams.toString()).toBe('favoritos=si')
    })
  })

  it('un esquema que no es `ordenable` no ofrece el control ni lee `?modo=`', () => {
    const { ordenable: _, ...sinModo } = ESQUEMA
    montar('?favoritos=si&modo=ordenar', sinModo)
    expect(screen.queryByRole('group', { name: 'Qué hacen los filtros' })).toBeNull()
    expect(screen.queryByText(/^Ordenando por/)).toBeNull()
  })
})

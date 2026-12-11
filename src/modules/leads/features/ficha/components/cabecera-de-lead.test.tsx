import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TipoDeLeadEnCatalogo } from '../../../entities/catalogos'
import { SIN_MARCAS } from '../../../entities/marcas'
import type { Marcas } from '../../marcas/hooks/use-marcas'
import { CabeceraDeLead } from './cabecera-de-lead'

afterEach(cleanup)

const tipo = { nombre: 'Mayorista', activo: true, clase: 'cliente', icono: null }

const BASE = {
  nombre: 'Ana Prieto',
  numeros: { numero: 124, numeroPropio: 12, creadorDelPropio: null },
  tipo: tipo as unknown as TipoDeLeadEnCatalogo,
  origen: { nombre: 'LIVE TIK TOK', activo: true, icono: null },
}

const marcasDe = (puestas: Partial<Marcas['marcas']> = {}) => {
  const favorito = vi.fn()
  const tachado = vi.fn()
  const marcas = {
    marcas: { ...SIN_MARCAS, ...puestas },
    favorito,
    tachado,
    etiqueta: vi.fn(),
    enCurso: { favorito: false, tachado: false, etiquetas: false },
  } as unknown as Marcas
  return { marcas, favorito, tachado }
}

const menu = <button type="button">Más acciones de Ana Prieto</button>

describe('CabeceraDeLead', () => {
  it('arriba el tipo, el número propio y el origen; abajo el nombre; sin el global ni «Tu»', () => {
    const { container } = render(<CabeceraDeLead {...BASE} />)
    const arriba = container.querySelector('[data-linea-de-arriba]')
    expect(arriba?.textContent).toBe('MayoristaN.º 12LIVE TIK TOK')
    const titulo = screen.getByRole('heading', { level: 1, name: 'Ana Prieto' })
    expect(arriba?.nextElementSibling).toBe(titulo)
    expect(titulo.getAttribute('title')).toBe('Ana Prieto')
    expect(container.textContent).not.toMatch(/124|Tu n\.º|Dueño/)
  })

  it('a la derecha, en este orden: favorito, tachar y el «⋯», con su estado', () => {
    const { marcas, favorito, tachado } = marcasDe({ esFavorito: true })
    render(<CabeceraDeLead {...BASE} marcas={marcas} menu={menu} />)
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent))
      // El «⋯» de la prueba se nombra por su texto.
      .toEqual(['Marcar como favorito', 'Tachar este lead', 'Más acciones de Ana Prieto'])
    const estrella = screen.getByRole('button', { name: 'Marcar como favorito' })
    const tachar = screen.getByRole('button', { name: 'Tachar este lead' })
    expect(estrella.getAttribute('aria-pressed')).toBe('true')
    expect(tachar.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(estrella)
    fireEvent.click(tachar)
    expect(favorito).toHaveBeenCalledWith(false)
    expect(tachado).toHaveBeenCalledWith(true)
  })

  it('tachado no raya el nombre', () => {
    render(<CabeceraDeLead {...BASE} marcas={marcasDe({ estaTachado: true }).marcas} />)
    const titulo = screen.getByRole('heading', { level: 1 })
    expect(titulo.className).not.toContain('line-through')
  })

  it('el propio de otra persona lleva su nombre; un origen apagado lo dice', () => {
    const { container } = render(
      <CabeceraDeLead
        {...BASE}
        numeros={{ ...BASE.numeros, creadorDelPropio: 'Berta' }}
        origen={{ nombre: 'Facebook', activo: false, icono: 'compartir' }}
      />,
    )
    expect(container.querySelector('[data-numero="propio"]')?.textContent).toBe('N.º 12 · Berta')
    expect(container.textContent).toContain('Facebook (inactivo)')
  })

  it('lo que no hay no se dibuja: sin propio ni origen, sólo el tipo; sin marcas ni menú, ningún botón', () => {
    const { container } = render(
      <CabeceraDeLead {...BASE} numeros={{ ...BASE.numeros, numeroPropio: null }} origen={null} />,
    )
    expect(container.querySelector('[data-linea-de-arriba]')?.textContent).toBe('Mayorista')
    expect(screen.queryByRole('button')).toBeNull()
  })
})

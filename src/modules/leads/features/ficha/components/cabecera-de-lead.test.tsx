import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { LeadDeFicha } from '../../../entities/ficha'
import { CabeceraDeLead } from './cabecera-de-lead'

afterEach(cleanup)

const ficha = {
  id: 'l-1',
  nombre: 'Ana Prieto',
  numeros: { numero: 124, numeroPropio: 12, creadorDelPropio: null },
  telefono: '59170000004',
  telefonoCc: null,
  tieneNombre: 'Rosa Mamani',
} as unknown as LeadDeFicha

describe('CabeceraDeLead', () => {
  it('el nombre con el «⋯» en la misma fila y el número propio debajo, sin «Tu» ni el dueño', () => {
    const { container } = render(
      <CabeceraDeLead
        ficha={ficha}
        menu={<button type="button">Más acciones de Ana Prieto</button>}
      />,
    )
    const titulo = screen.getByRole('heading', { level: 1, name: 'Ana Prieto' })
    const menu = screen.getByRole('button', { name: 'Más acciones de Ana Prieto' })
    // La fila del nombre: el `h1` y la esquina del «⋯» son hermanos.
    expect(menu.parentElement?.parentElement).toBe(titulo.parentElement)
    expect(container.querySelector('[data-numero="propio"]')?.textContent).toBe('N.º 12')
    // El global y el dueño van en «Información del lead».
    expect(container.textContent).not.toContain('124')
    expect(container.textContent).not.toMatch(/Tu n\.º|Dueño/)
    // El teléfono va en «Datos»: no se repite en la cabecera.
    expect(container.textContent).not.toContain('70000004')
  })

  it('el propio de otra persona lleva su nombre', () => {
    const { container } = render(
      <CabeceraDeLead
        ficha={{ ...ficha, numeros: { ...ficha.numeros, creadorDelPropio: 'Berta' } }}
      />,
    )
    expect(container.querySelector('[data-numero="propio"]')?.textContent).toBe('N.º 12 · Berta')
  })

  it('sin propio ni menú, sólo el nombre: el global no sube a la cabecera', () => {
    const { container } = render(
      <CabeceraDeLead ficha={{ ...ficha, numeros: { ...ficha.numeros, numeroPropio: null } }} />,
    )
    expect(screen.queryByRole('button')).toBeNull()
    expect(container.textContent).toBe('Ana Prieto')
  })
})

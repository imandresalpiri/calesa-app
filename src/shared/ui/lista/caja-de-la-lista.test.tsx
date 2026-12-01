import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Table, TableBody, TableCell, TableHeader, TableRow } from '../table'
import { CajaDeLaLista } from './caja-de-la-lista'
import { CabeceraPegada, TablaDeLista } from './tabla-de-lista'

vi.mock('next/navigation', () => ({
  usePathname: () => '/leads',
  useSearchParams: () => new URLSearchParams(''),
}))

afterEach(cleanup)

function Tabla() {
  return (
    <TablaDeLista>
      <TableHeader>
        <TableRow>
          <CabeceraPegada lado="nombre">Nombre</CabeceraPegada>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Ana</TableCell>
        </TableRow>
      </TableBody>
    </TablaDeLista>
  )
}

describe('CajaDeLaLista', () => {
  it('la tabla de adentro deja el desplazamiento a la caja: un solo contenedor que se desplaza, y la cabecera pegada a la caja', () => {
    const { container } = render(
      <CajaDeLaLista pie={<p>pie</p>}>
        <Tabla />
      </CajaDeLaLista>,
    )
    const area = container.querySelector('[data-area-de-la-lista]')
    const tabla = area?.querySelector(':scope > [data-tabla-de-lista]')
    expect(tabla).not.toBeNull()
    const desplazable = tabla?.querySelector('[data-slot="table-container"]')
    expect(desplazable?.className).toContain('caja:overflow-visible')
    expect(desplazable?.className).toContain('caja:[container-type:normal]')
    expect(screen.getByRole('columnheader', { name: 'Nombre' }).className).toContain('caja:z-30')
    expect(screen.getByText('pie')).toBeDefined()
  })

  it('fuera de la caja la tabla conserva su tarjeta y su desplazamiento; una tabla dentro de otra, también', () => {
    const { container } = render(
      <>
        <Tabla />
        <CajaDeLaLista>
          <TablaDeLista>
            <TableBody>
              <TableRow>
                <TableCell>
                  <Table>
                    <TableBody>
                      <TableRow>
                        <TableCell>
                          <Tabla />
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableCell>
              </TableRow>
            </TableBody>
          </TablaDeLista>
        </CajaDeLaLista>
      </>,
    )
    const tablas = container.querySelectorAll('[data-tabla-de-lista]')
    expect(tablas).toHaveLength(1)
  })

  it('sin nada al pie no dibuja el pie', () => {
    const { container } = render(
      <CajaDeLaLista centrado>
        <p>vacío</p>
      </CajaDeLaLista>,
    )
    expect(container.querySelector('[data-area-de-la-lista]')?.className).toContain(
      'caja:place-items-center',
    )
    expect(container.textContent).toBe('vacío')
  })
})

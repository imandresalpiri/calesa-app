import { cleanup, render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { AlLugarDelVehiculo, elegirLugarDelVehiculo } from './al-lugar-del-vehiculo'
import { LugarDelVehiculo } from './lugar-del-vehiculo'
import { ProveedorDeLaRanuraDeLaCabecera } from './proveedor-de-la-ranura-de-la-cabecera'

afterEach(cleanup)

// La tarjeta de prueba: cuenta cuántas veces se montó.
const montajes = { n: 0 }
function Tarjeta() {
  useEffect(() => {
    montajes.n += 1
  }, [])
  return (
    <button type="button" data-tarjeta="">
      Tarjeta
    </button>
  )
}

// Lo que pone `src/app`: la tarjeta fuera de la `key` de la hoja y la hoja con su lugar.
function Pantalla({ hoja }: { hoja: string }) {
  return (
    <ProveedorDeLaRanuraDeLaCabecera reservaDelVehiculo={<span data-quieta="">Quieta</span>}>
      <AlLugarDelVehiculo>
        <Tarjeta />
      </AlLugarDelVehiculo>
      <div key={hoja} data-hoja={hoja}>
        <LugarDelVehiculo />
      </div>
    </ProveedorDeLaRanuraDeLaCabecera>
  )
}

const conRectangulos = (n: number) =>
  ({ getClientRects: () => ({ length: n }) }) as unknown as HTMLElement

// docs/GLOSARIO.md › «Lugar del vehículo».
describe('El lugar del vehículo', () => {
  it('sin la ranura dibuja la tarjeta de ejemplo, y la tarjeta va donde está', () => {
    const { container } = render(
      <>
        <LugarDelVehiculo />
        <div data-suelta="">
          <AlLugarDelVehiculo>
            <Tarjeta />
          </AlLugarDelVehiculo>
        </div>
      </>,
    )
    expect(container.querySelector('[data-muestra-del-vehiculo]')).not.toBeNull()
    expect(container.querySelector('[data-suelta] > [data-tarjeta]')).not.toBeNull()
  })

  it('con la ranura dibuja la reserva quieta, fuera del árbol de accesibilidad, y la tarjeta baja a su lugar', () => {
    const { container } = render(<Pantalla hoja="a" />)
    const reserva = container.querySelector('[data-hoja="a"] [data-reserva-del-vehiculo]')
    expect(reserva?.getAttribute('aria-hidden')).toBe('true')
    expect(reserva?.hasAttribute('inert')).toBe(true)
    expect(reserva?.querySelector('[data-quieta]')).not.toBeNull()
    expect(
      container.querySelector(
        '[data-hoja="a"] [data-lugar-del-vehiculo] > [data-al-lugar] > [data-tarjeta]',
      ),
    ).not.toBeNull()
    expect(screen.getAllByRole('button', { name: 'Tarjeta' })).toHaveLength(1)
  })

  it('cuando la hoja se vuelve a montar, la tarjeta pasa al lugar nuevo sin volver a montarse y conserva el foco', () => {
    montajes.n = 0
    const { container, rerender } = render(<Pantalla hoja="a" />)
    const tarjeta = screen.getByRole('button', { name: 'Tarjeta' })
    tarjeta.focus()
    rerender(<Pantalla hoja="b" />)
    expect(container.querySelector('[data-hoja="a"]')).toBeNull()
    expect(container.querySelector('[data-hoja="b"] [data-al-lugar] > [data-tarjeta]')).toBe(
      tarjeta,
    )
    expect(montajes.n).toBe(1)
    expect(document.activeElement).toBe(tarjeta)
  })

  it('elige el lugar a la vista; si ninguno lo está, el actual y, si no, el primero', () => {
    const escondido = conRectangulos(0)
    const otro = conRectangulos(0)
    const visible = conRectangulos(1)
    expect(elegirLugarDelVehiculo(new Set([escondido, visible]), escondido)).toBe(visible)
    expect(elegirLugarDelVehiculo(new Set([escondido, otro]), otro)).toBe(otro)
    expect(elegirLugarDelVehiculo(new Set([escondido, otro]), null)).toBe(escondido)
    expect(elegirLugarDelVehiculo(new Set(), null)).toBeNull()
  })
})

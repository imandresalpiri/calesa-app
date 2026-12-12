import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { CeldaElegida } from '../../../entities/cotizador/destino-de-la-cifra'
import { celdaDeLaHoja, useCeldaElegida } from './use-celda-elegida'

afterEach(cleanup)

const LINEA = '11111111-1111-4111-8111-111111111111'

// Una hoja mínima: la Logística de una línea (su valor es un botón, como en la `XCell`), la Cantidad, las notas y «Ayuda», fuera de las celdas.
function Hoja({ alElegir }: { alElegir: (celda: CeldaElegida) => void }) {
  const { celda, alEnfocar } = useCeldaElegida()
  alElegir(celda)
  return (
    <form onFocus={alEnfocar}>
      <table>
        <tbody>
          <tr>
            <td {...celdaDeLaHoja(LINEA, 'logistica')}>
              <button type="button">Logística 30,00</button>
            </td>
            <td {...celdaDeLaHoja(LINEA, 'cantidad')}>
              <input aria-label="Cantidad" defaultValue="1" />
            </td>
          </tr>
        </tbody>
      </table>
      <textarea aria-label="Notas" />
      <button type="button">Ayuda</button>
    </form>
  )
}

function montar() {
  let ultima: CeldaElegida = null
  render(
    <Hoja
      alElegir={(celda) => {
        ultima = celda
      }}
    />,
  )
  return () => ultima
}

describe('la celda elegida para la ayuda al cotizar', () => {
  it('el foco en el valor de la Logística la elige', () => {
    const elegida = montar()
    act(() => {
      screen.getByRole('button', { name: 'Logística 30,00' }).focus()
    })
    expect(elegida()).toEqual({ lineaId: LINEA, campo: 'logistica' })
  })

  it('el foco en las notas da «otra»', () => {
    const elegida = montar()
    act(() => {
      screen.getByRole('textbox', { name: 'Notas' }).focus()
    })
    expect(elegida()).toBe('otra')
  })

  it('el foco en «Ayuda» no cambia la elegida', () => {
    const elegida = montar()
    act(() => {
      screen.getByRole('textbox', { name: 'Cantidad' }).focus()
    })
    act(() => {
      screen.getByRole('button', { name: 'Ayuda' }).focus()
    })
    expect(elegida()).toEqual({ lineaId: LINEA, campo: 'cantidad' })
  })
})

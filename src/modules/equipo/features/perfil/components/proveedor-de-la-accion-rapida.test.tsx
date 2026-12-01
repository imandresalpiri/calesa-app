import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAccionRapida } from '../hooks/use-accion-rapida'
import { ProveedorDeLaAccionRapida } from './proveedor-de-la-accion-rapida'

afterEach(cleanup)

function Probador() {
  const { guardada, elegir, sinGuardar } = useAccionRapida()
  return (
    <>
      <p data-testid="estado">
        {guardada ?? 'nada'}:{sinGuardar ? 'sin guardar' : 'guardada'}
      </p>
      <button
        type="button"
        onClick={() => {
          elegir('cotizacion')
        }}
      >
        cotizar
      </button>
      <button
        type="button"
        onClick={() => {
          elegir('tarea')
        }}
      >
        tarea
      </button>
    </>
  )
}

describe('<ProveedorDeLaAccionRapida>', () => {
  it('arranca como la dejó la persona y cambia al instante', async () => {
    const alGuardar = vi.fn().mockResolvedValue(true)
    render(
      <ProveedorDeLaAccionRapida inicial="lead" alGuardar={alGuardar}>
        <Probador />
      </ProveedorDeLaAccionRapida>,
    )
    expect(screen.getByTestId('estado').textContent).toBe('lead:guardada')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'cotizar' }))
      await Promise.resolve()
    })
    expect(alGuardar).toHaveBeenCalledWith('cotizacion')
    expect(screen.getByTestId('estado').textContent).toBe('cotizacion:guardada')
  })

  it('si no quedó guardada, la elegida vale igual y queda sin guardar', async () => {
    const alGuardar = vi.fn().mockResolvedValue(false)
    render(
      <ProveedorDeLaAccionRapida inicial={null} alGuardar={alGuardar}>
        <Probador />
      </ProveedorDeLaAccionRapida>,
    )
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'tarea' }))
      await Promise.resolve()
    })
    expect(screen.getByTestId('estado').textContent).toBe('tarea:sin guardar')
  })

  it('dos elecciones seguidas no mandan dos pedidos a la vez: al terminar el primero sale la última', async () => {
    const respuestas: ((guardado: boolean) => void)[] = []
    const alGuardar = vi.fn(
      () =>
        new Promise<boolean>((resolver) => {
          respuestas.push(resolver)
        }),
    )
    render(
      <ProveedorDeLaAccionRapida inicial={null} alGuardar={alGuardar}>
        <Probador />
      </ProveedorDeLaAccionRapida>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'cotizar' }))
    fireEvent.click(screen.getByRole('button', { name: 'tarea' }))
    expect(alGuardar).toHaveBeenCalledTimes(1)
    expect(alGuardar).toHaveBeenLastCalledWith('cotizacion')

    await act(() => Promise.resolve(respuestas[0]?.(true)))
    expect(alGuardar).toHaveBeenCalledTimes(2)
    expect(alGuardar).toHaveBeenLastCalledWith('tarea')
    await act(() => Promise.resolve(respuestas[1]?.(true)))
    expect(alGuardar).toHaveBeenCalledTimes(2)
    expect(screen.getByTestId('estado').textContent).toBe('tarea:guardada')
  })
})

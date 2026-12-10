import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ marcar: vi.fn(), quitar: vi.fn() }))

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }))
vi.mock('../actions/marcar-final', () => ({ marcarFinal: h.marcar }))
vi.mock('../actions/quitar-final', () => ({ quitarFinal: h.quitar }))
vi.mock('@/shared/ui/toasts', () => ({ avisarExito: vi.fn() }))

import { ContextoDeLasAyudasDeLaFinal, type AyudasDeLaFinal } from './ayudas-de-la-final'
import { ConfirmarMarcarFinal } from './confirmar-marcar-final'
import { ConfirmarQuitarFinal } from './confirmar-quitar-final'
import { ID, LEAD, ORIGEN, VEHICULO, ayudas } from './marcar-final.soporte'

afterEach(cleanup)

const FINAL: AyudasDeLaFinal = {
  ...ayudas({}),
  leerEfectos: () =>
    Promise.resolve({
      ok: true,
      data: {
        clase: 'final',
        origenId: ORIGEN,
        leadId: LEAD,
        vehiculoId: VEHICULO,
        preventas: 0,
        hayMas: false,
        leadAProspecto: false,
        comprobante: null,
        aprobada: null,
        sinAnotacion: false,
        nombres: { lead: 'Rosa', vehiculo: 'Hilux' },
      },
    }),
}

// El diálogo de las filas es uno por pantalla: se abre, se confirma, se cierra y se vuelve a abrir sin desmontarse.
function dibujar(ayuda: AyudasDeLaFinal, dialogo: (abierto: boolean) => ReactNode) {
  const arbol = (abierto: boolean) => (
    <ContextoDeLasAyudasDeLaFinal.Provider value={ayuda}>
      {dialogo(abierto)}
    </ContextoDeLasAyudasDeLaFinal.Provider>
  )
  const vista = render(arbol(true))
  return (abierto: boolean) => {
    vista.rerender(arbol(abierto))
  }
}

const boton = (nombre: string) => screen.getByRole<HTMLButtonElement>('button', { name: nombre })
const encendido = (nombre: string) => waitFor(() => expect(boton(nombre).disabled).toBe(false))

describe('un diálogo de la final que se usa otra vez', () => {
  it('marcar: lo elegido y el «Marcando…» no quedan', async () => {
    h.marcar.mockResolvedValue({ data: { ok: true, data: null } })
    const alCerrar = vi.fn()
    const abrir = dibujar(ayudas({ leadId: null }), (abierto) => (
      <ConfirmarMarcarFinal
        abierto={abierto}
        alCerrar={alCerrar}
        id={ID}
        numero={7}
        privada={false}
        focoAlCerrar={undefined}
      />
    ))
    fireEvent.click(await screen.findByRole('button', { name: 'Elegir a Rosa' }))
    await encendido('Marcar final')
    fireEvent.click(boton('Marcar final'))
    await waitFor(() => expect(alCerrar).toHaveBeenCalled())
    abrir(false)
    abrir(true)
    expect(await screen.findByRole('button', { name: 'Elegir a Rosa' })).toBeTruthy()
    expect(boton('Cancelar').disabled).toBe(false)
    expect(screen.queryByRole('button', { name: 'Marcando…' })).toBeNull()
  })

  it('quitar: el motivo y el «Quitando…» no quedan', async () => {
    h.quitar.mockResolvedValue({
      data: {
        ok: true,
        data: { restauradas: 0, noRestauradas: 0, comprobanteAnulado: null, sinAnotacion: false },
      },
    })
    const alCerrar = vi.fn()
    const abrir = dibujar(FINAL, (abierto) => (
      <ConfirmarQuitarFinal
        abierto={abierto}
        alCerrar={alCerrar}
        id={ID}
        numero={7}
        actualizadoEn="2026-11-07T11:00:00.123456+00:00"
        focoAlCerrar={undefined}
      />
    ))
    fireEvent.change(await screen.findByRole('textbox'), { target: { value: 'Se cayó' } })
    await encendido('Quitar final')
    fireEvent.click(boton('Quitar final'))
    await waitFor(() => expect(alCerrar).toHaveBeenCalled())
    abrir(false)
    abrir(true)
    expect((await screen.findByRole<HTMLTextAreaElement>('textbox')).value).toBe('')
    expect(boton('Cancelar').disabled).toBe(false)
    expect(screen.queryByRole('button', { name: 'Quitando…' })).toBeNull()
  })
})

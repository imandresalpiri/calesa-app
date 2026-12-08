import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as Toasts from '@/shared/ui/toasts'
import { DATOS_DE_PRUEBA } from '../../../../entities/tarjeta/compartir/compartir.soporte'

// La vista por defecto de «Compartir la cotización» (docs/GLOSARIO.md): en cuál abre y la tuerca que la cambia. El resto del panel, en
// `panel-de-compartir.test.tsx`.
const pedirLosDatos = vi.hoisted(() => vi.fn())
const pedirElArteParaCompartir = vi.hoisted(() => vi.fn())
vi.mock('../../../../areas/tarjeta/composicion-compartir.client', () => ({
  pedirLosDatos,
  pedirElArteParaCompartir,
  pedirLaImagenParaCompartir: vi.fn(() => new Promise(() => undefined)),
  pedirLasFotos: vi.fn(() => Promise.resolve({ ok: true, data: [] })),
  pedirLaFoto: vi.fn(),
  pedirElDocumentoDelArte: vi.fn(() => new Promise(() => undefined)),
  apilarImagenes: vi.fn(),
  adelantarLaImagen: vi.fn(),
  tomarLaAdelantada: vi.fn(() => null),
  MENSAJE_SIN_ACCESO: 'No tienes acceso a esta cotización.',
}))
vi.mock('../../actions/asistente/generar-texto', () => ({ generarTextoConElAsistente: vi.fn() }))
vi.mock('../../actions/asistente/reescribir-texto', () => ({
  reescribirTextoConElAsistente: vi.fn(),
}))
vi.mock('@/modules/empresa/client', () => ({
  LARGO_MAXIMO_TEXTO_DEL_ASISTENTE: 8000,
  LARGO_MAXIMO_INSTRUCCION_DEL_ASISTENTE: 500,
  esCausaDelAsistente: () => false,
  accionDelAsistente: vi.fn(),
}))
vi.mock('@/modules/vehiculos/client', () => ({
  ActualizarDatosEnElLugar: () => <button type="button">Actualizar datos del vehículo</button>,
}))

// La preferencia `compartir.vista` se guarda con la action de equipo (del servidor).
const guardarPreferencia = vi.hoisted(() => vi.fn())
vi.mock('@/modules/equipo/client', () => ({
  CLAVE_DE_VISTA_DE_COMPARTIR: 'compartir.vista',
  guardarPreferencia,
}))

const avisarError = vi.hoisted(() => vi.fn())
vi.mock('@/shared/ui/toasts', async (original) => ({
  ...(await original<typeof Toasts>()),
  avisarError,
}))

// El «+» de cotizar encima trae la action (del servidor) y el router: tiene sus pruebas en `boton-de-cotizar-encima.test.tsx`.
vi.mock('../../../encima/hooks/use-cotizar-encima', () => ({
  useCotizarEncima: () => ({
    enviando: false,
    resultado: null,
    cotizar: vi.fn(),
    recargar: vi.fn(),
    abrir: vi.fn(),
  }),
}))

import { PanelDeCompartir } from './panel-de-compartir'
import { ARTE_DE_PRUEBA, ID } from './panel-de-compartir.soporte'

function abrir() {
  render(<PanelDeCompartir abierto alCerrar={() => undefined} cotizacionId={ID} />)
}

const interruptor = () => screen.getByRole('group', { name: 'Vista' })

const conLaVista = (vistaPorDefecto: (typeof DATOS_DE_PRUEBA)['vistaPorDefecto'] | object) => ({
  ok: true,
  data: { ...DATOS_DE_PRUEBA, vistaPorDefecto },
})

const marcada = () =>
  within(interruptor())
    .getAllByRole('button')
    .filter((boton) => boton.getAttribute('aria-pressed') === 'true')
    .map((boton) => boton.getAttribute('aria-label'))

// En jsdom el menú no termina de cerrarse (su animación de salida no corre): si sigue en el documento, se elige ahí.
async function elegirEnLaTuerca(nombre: string) {
  if (screen.queryByRole('menu') === null) {
    const tuerca = screen.getByRole('button', { name: 'Vista al abrir' })
    act(() => {
      fireEvent.pointerDown(tuerca)
      fireEvent.mouseDown(tuerca)
      fireEvent.click(tuerca)
    })
  }
  fireEvent.click(await screen.findByRole('menuitemradio', { name: nombre }))
}

beforeEach(() => {
  guardarPreferencia.mockResolvedValue({ data: { ok: true, data: undefined } })
  pedirLosDatos.mockResolvedValue({ ok: true, data: DATOS_DE_PRUEBA })
  pedirElArteParaCompartir.mockResolvedValue({ ok: true, data: ARTE_DE_PRUEBA })
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('<PanelDeCompartir>: la vista por defecto', () => {
  it('mientras lee, ninguna vista marcada, la tuerca apagada y «Preparando…»; al llegar, abre en la de la persona', async () => {
    let llegar: (valor: unknown) => void = () => undefined
    pedirLosDatos.mockReturnValue(
      new Promise((resolver) => {
        llegar = resolver
      }),
    )
    abrir()
    expect(marcada()).toEqual([])
    expect(screen.getByRole('button', { name: 'Vista al abrir' }).hasAttribute('disabled')).toBe(
      true,
    )
    expect(screen.getByText(/Preparando…/)).toBeTruthy()
    act(() => {
      llegar(conLaVista({ deLaPersona: 'texto', deLaEmpresa: 'pdf' }))
    })
    await screen.findByText('Creado por Ana Pérez')
    expect(marcada()).toEqual(['Ver el texto'])
    expect(screen.getByRole('textbox', { name: 'Texto para compartir' })).toBeTruthy()
  })

  it('sin elegir, abre en la de la empresa', async () => {
    pedirLosDatos.mockResolvedValue(conLaVista({ deLaPersona: null, deLaEmpresa: 'pdf' }))
    abrir()
    await screen.findByText('Creado por Ana Pérez')
    expect(marcada()).toEqual(['Ver el PDF'])
  })

  it('la tuerca cambia la vista y la guarda; «Lo de la empresa» borra la preferencia', async () => {
    pedirLosDatos.mockResolvedValue(conLaVista({ deLaPersona: null, deLaEmpresa: 'texto' }))
    abrir()
    await screen.findByText('Creado por Ana Pérez')
    await elegirEnLaTuerca('PDF')
    expect(marcada()).toEqual(['Ver el PDF'])
    expect(guardarPreferencia).toHaveBeenLastCalledWith({ clave: 'compartir.vista', valor: 'pdf' })
    await elegirEnLaTuerca('Lo de la empresa (Texto)')
    expect(marcada()).toEqual(['Ver el texto'])
    expect(guardarPreferencia).toHaveBeenLastCalledWith({ clave: 'compartir.vista', valor: null })
  })

  it('si no se guarda, la vista se queda y lo avisa con «Reintentar»', async () => {
    guardarPreferencia.mockResolvedValue({
      data: { ok: false, error: { codigo: 'inesperado', mensaje: 'x' } },
    })
    abrir()
    await screen.findByText('Creado por Ana Pérez')
    await elegirEnLaTuerca('Texto')
    await vi.waitFor(() => {
      expect(avisarError).toHaveBeenCalledWith(
        { codigo: 'inesperado', mensaje: 'No se guardó tu vista por defecto: esta vez se ve así.' },
        expect.objectContaining({ alReintentar: expect.any(Function) }),
      )
    })
    expect(marcada()).toEqual(['Ver el texto'])
  })

  it('el PDF sin red abre en la imagen y el aviso lo dice', async () => {
    const enLinea = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    try {
      pedirLosDatos.mockResolvedValue(conLaVista({ deLaPersona: 'pdf', deLaEmpresa: 'imagen' }))
      abrir()
      await screen.findByText('Creado por Ana Pérez')
      expect(marcada()).toEqual(['Ver la imagen'])
      expect(
        screen.getByText('No hay conexión: se abrió en la imagen porque el PDF la necesita.'),
      ).toBeTruthy()
    } finally {
      enLinea.mockRestore()
    }
  })
})

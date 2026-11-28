import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArteParaCompartir, PlantillaParaCompartir } from '@/modules/artes/client'
import { CLASE_LIVE } from '@/shared/ui/guion-live'
import { DATOS_DE_PRUEBA } from '../../../../entities/tarjeta/compartir/compartir.soporte'

const pedirLosDatos = vi.hoisted(() => vi.fn())
const pedirElArteParaCompartir = vi.hoisted(() => vi.fn())
const pedirLaImagenParaCompartir = vi.hoisted(() => vi.fn())
vi.mock('../../../../areas/tarjeta/composicion-compartir.client', () => ({
  pedirLosDatos,
  pedirElArteParaCompartir,
  pedirLaImagenParaCompartir,
  pedirLasFotos: vi.fn(() => Promise.resolve({ ok: true, data: [] })),
  pedirLaFoto: vi.fn(),
  pedirElDocumentoDelArte: vi.fn(() => new Promise(() => undefined)),
  apilarImagenes: vi.fn(),
  MENSAJE_SIN_ACCESO: 'No tienes acceso a esta cotización.',
}))

import { PanelDeCompartir } from './panel-de-compartir'

const ID = '0b7a2f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b'

// Una plantilla de arte de imagen para el selector.
const PLANTILLA_DE_PRUEBA: PlantillaParaCompartir = {
  id: '55555555-5555-4555-8555-555555555555',
  nombre: 'Post del lote',
  formato: 'cuadrado',
  ancho: 1080,
  alto: 1080,
}

// Lo que se lee de artes: sin plantilla por defecto (se ve la tarjeta de la cotización), una plantilla de imagen ofrecida y el texto base.
const ARTE_DE_PRUEBA: ArteParaCompartir = {
  datos: {
    deEjemplo: false,
    vehiculo: null,
    cotizacion: {
      id: ID,
      numero: 12,
      total: { conMoneda: '$ 1.300,00', sinMoneda: '1.300,00' },
      modo: 'Oficial',
      venceEl: '2026-12-31',
      celdas: {},
      imagen: {
        src: `/cotizaciones/${ID}/imagen`,
        srcSinMoneda: `/cotizaciones/${ID}/imagen?sin-moneda=1`,
      },
    },
    lead: null,
    asesor: null,
    empresa: { nombre: 'Calesa', web: null, redes: {}, zona: 'America/La_Paz', locale: 'es-BO' },
  },
  origen: { tipo: 'subasta', campos: [] },
  logos: [],
  textoBase: 'Total: {total}',
  plantillas: {
    imagen: { filas: [PLANTILLA_DE_PRUEBA], hayMas: true, porDefecto: null },
    pdf: { filas: [], hayMas: false, porDefecto: null },
  },
  documentos: {},
}

function abrir(cotizacionId = ID) {
  render(<PanelDeCompartir abierto alCerrar={() => undefined} cotizacionId={cotizacionId} />)
}

const interruptor = () => screen.getByRole('group', { name: 'Vista' })

beforeEach(() => {
  pedirLosDatos.mockResolvedValue({ ok: true, data: DATOS_DE_PRUEBA })
  pedirElArteParaCompartir.mockResolvedValue({ ok: true, data: ARTE_DE_PRUEBA })
  // La imagen de la tarjeta no llega en jsdom (no hay lienzo): queda «Preparando la imagen…».
  pedirLaImagenParaCompartir.mockReturnValue(new Promise(() => undefined))
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  document.documentElement.classList.remove(CLASE_LIVE)
})

describe('<PanelDeCompartir>', () => {
  it('abre en la imagen: sin plantilla por defecto, la tarjeta de la cotización que se prepara, con el autor y «Compartir» apagado con su motivo', async () => {
    abrir()
    expect(await screen.findByText('Creado por Ana Pérez')).toBeTruthy()
    expect(
      await screen.findByRole('button', { name: 'Imagen: Tarjeta de la cotización' }),
    ).toBeTruthy()
    expect(screen.getByText('Preparando la imagen…')).toBeTruthy()
    const compartir = screen.getByRole('button', { name: 'Compartir' })
    expect(
      compartir.hasAttribute('disabled') || compartir.getAttribute('aria-disabled') === 'true',
    ).toBe(true)
    expect(screen.getByText(/La imagen todavía no está lista\./)).toBeTruthy()
  })

  it('el interruptor: tres vistas con «aria-pressed» y las flechas cambian de vista', async () => {
    abrir()
    await screen.findByText('Creado por Ana Pérez')
    const imagen = within(interruptor()).getByRole('button', { name: 'Ver la imagen' })
    expect(imagen.getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(imagen, { key: 'ArrowRight' })
    const texto = within(interruptor()).getByRole('button', { name: 'Ver el texto' })
    expect(texto.getAttribute('aria-pressed')).toBe('true')
    expect(document.activeElement).toBe(texto)
    fireEvent.keyDown(texto, { key: 'End' })
    expect(
      within(interruptor())
        .getByRole('button', { name: 'Ver el PDF' })
        .getAttribute('aria-pressed'),
    ).toBe('true')
    expect(screen.getByRole('button', { name: 'Descargar PDF' }).hasAttribute('disabled')).toBe(
      false,
    )
    expect(screen.getByRole('button', { name: 'PDF: PDF de la cotización' })).toBeTruthy()
  })

  it('el texto: el texto base armado con la cotización, «Copiar texto» con su motivo y sin selector', async () => {
    abrir()
    await screen.findByText('Creado por Ana Pérez')
    fireEvent.click(within(interruptor()).getByRole('button', { name: 'Ver el texto' }))
    const campo = (await screen.findByRole('textbox')) as HTMLTextAreaElement
    expect(campo.value).toBe('Total: $ 1.300,00')
    // jsdom no tiene portapapeles: «Copiar texto» se apaga con el motivo del navegador, no con el del texto.
    expect(screen.getByRole('button', { name: 'Copiar texto' })).toBeTruthy()
    expect(screen.getByText('Este navegador no permite copiar texto.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Imagen:/ })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Volver al texto base' }).hasAttribute('disabled'),
    ).toBe(true)
  })

  it('lo que no se ve: «No tienes acceso a esta cotización.» con «Cerrar»', async () => {
    pedirLosDatos.mockResolvedValue({
      ok: false,
      error: { codigo: 'no_encontrado', mensaje: 'No tienes acceso a esta cotización.' },
    })
    abrir()
    expect(await screen.findByText('No tienes acceso a esta cotización.')).toBeTruthy()
    // «Cerrar» en el pie, además de la ✕ del modal.
    expect(screen.getAllByRole('button', { name: 'Cerrar' })).toHaveLength(2)
    expect(screen.queryByRole('group', { name: 'Vista' })).toBeNull()
  })

  it('un fallo al leer: el motivo en el área con «Reintentar», y el interruptor sigue', async () => {
    pedirLosDatos.mockResolvedValue({
      ok: false,
      error: { codigo: 'inesperado', mensaje: 'Algo salió mal.' },
    })
    abrir()
    expect(await screen.findByText('No se pudo leer la cotización.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy()
    expect(interruptor()).toBeTruthy()
  })

  it('un id que no es de una cotización no pide nada', async () => {
    abrir('../x')
    expect(await screen.findByText('No tienes acceso a esta cotización.')).toBeTruthy()
    expect(pedirLosDatos).not.toHaveBeenCalled()
  })
})

describe('<PanelDeCompartir> con el Modo Live', () => {
  beforeEach(() => {
    document.documentElement.classList.add(CLASE_LIVE)
  })

  it('el texto a la vista va sin moneda y de sólo lectura', async () => {
    abrir()
    await screen.findByText('Creado por Ana Pérez')
    fireEvent.click(within(interruptor()).getByRole('button', { name: 'Ver el texto' }))
    const campo = (await screen.findByRole('textbox')) as HTMLTextAreaElement
    expect(campo.value).toBe('Total: 1.300,00')
    expect(campo.readOnly).toBe(true)
  })

  it('pide la imagen de la tarjeta sin moneda para verla y la completa para compartirla', async () => {
    abrir()
    await screen.findByText('Creado por Ana Pérez')
    await vi.waitFor(() => {
      expect(pedirLaImagenParaCompartir).toHaveBeenCalledWith(ID, expect.anything(), {
        sinMoneda: true,
      })
      expect(pedirLaImagenParaCompartir).toHaveBeenCalledWith(ID, expect.anything(), {
        sinMoneda: false,
      })
    })
  })
})

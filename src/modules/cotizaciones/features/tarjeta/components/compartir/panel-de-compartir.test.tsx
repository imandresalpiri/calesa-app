import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CLASE_LIVE } from '@/shared/ui/guion-live'
import { DATOS_DE_PRUEBA } from '../../../../entities/tarjeta/compartir/compartir.soporte'

const pedirLosDatos = vi.hoisted(() => vi.fn())
const pedirElArteParaCompartir = vi.hoisted(() => vi.fn())
const pedirLaImagenParaCompartir = vi.hoisted(() => vi.fn())
const adelantarLaImagen = vi.hoisted(() => vi.fn())
vi.mock('../../../../areas/tarjeta/composicion-compartir.client', () => ({
  pedirLosDatos,
  pedirElArteParaCompartir,
  pedirLaImagenParaCompartir,
  pedirLasFotos: vi.fn(() => Promise.resolve({ ok: true, data: [] })),
  pedirLaFoto: vi.fn(),
  pedirElDocumentoDelArte: vi.fn(() => new Promise(() => undefined)),
  apilarImagenes: vi.fn(),
  adelantarLaImagen,
  tomarLaAdelantada: vi.fn(() => null),
  MENSAJE_SIN_ACCESO: 'No tienes acceso a esta cotización.',
}))

const generarTextoConElAsistente = vi.hoisted(() => vi.fn())
vi.mock('../../actions/asistente/generar-texto', () => ({ generarTextoConElAsistente }))
vi.mock('../../actions/asistente/reescribir-texto', () => ({
  reescribirTextoConElAsistente: vi.fn(),
}))
// La entrada de cliente de empresa trae la action del tipo de cambio (del servidor): lo del asistente, como lo da empresa.
vi.mock('@/modules/empresa/client', () => ({
  LARGO_MAXIMO_TEXTO_DEL_ASISTENTE: 8000,
  LARGO_MAXIMO_INSTRUCCION_DEL_ASISTENTE: 500,
  esCausaDelAsistente: (causa: unknown) =>
    causa === 'configurar' || causa === 'reemplazar_la_clave',
  accionDelAsistente: (causa: string) => ({
    tipo: 'ir',
    etiqueta: causa === 'configurar' ? 'Configurar en Integraciones' : 'Reemplazar la clave',
    ruta: '/configuracion/empresa/integraciones',
  }),
}))

// La entrada de cliente de vehiculos trae actions del servidor: «Actualizar datos del vehículo» tiene sus pruebas allá.
vi.mock('@/modules/vehiculos/client', () => ({
  ActualizarDatosEnElLugar: () => <button type="button">Actualizar datos del vehículo</button>,
}))

// La entrada de cliente de equipo trae la action de la preferencia (del servidor): la tuerca tiene sus pruebas en `panel-de-compartir-vista.test.tsx`.
vi.mock('@/modules/equipo/client', () => ({
  CLAVE_DE_VISTA_DE_COMPARTIR: 'compartir.vista',
  guardarPreferencia: vi.fn(),
}))

// El «+» de cotizar encima trae la action (del servidor) y el router: lo que hace tiene sus pruebas en `boton-de-cotizar-encima.test.tsx`.
const cotizarEncima = vi.hoisted(() => vi.fn())
vi.mock('../../../encima/hooks/use-cotizar-encima', () => ({
  useCotizarEncima: () => ({
    enviando: false,
    resultado: null,
    cotizar: cotizarEncima,
    recargar: vi.fn(),
    abrir: vi.fn(),
  }),
}))

import { PanelDeCompartir } from './panel-de-compartir'
import { ARTE_DE_PRUEBA, ID } from './panel-de-compartir.soporte'

function abrir(cotizacionId = ID) {
  render(<PanelDeCompartir abierto alCerrar={() => undefined} cotizacionId={cotizacionId} />)
}

const interruptor = () => screen.getByRole('group', { name: 'Vista' })

const ATAJO = { id: 'para-whatsapp', nombre: 'Para WhatsApp' }
const CON_ASISTENTE = {
  ...DATOS_DE_PRUEBA,
  situacion: {
    ...DATOS_DE_PRUEBA.situacion,
    puedeConfigurar: true,
    asistente: { configurado: true, atajos: [ATAJO] },
  },
}

async function abrirElTexto() {
  abrir()
  await screen.findByText('Creado por Ana Pérez')
  fireEvent.click(within(interruptor()).getByRole('button', { name: 'Ver el texto' }))
  return (await screen.findByRole('textbox', {
    name: 'Texto para compartir',
  })) as HTMLTextAreaElement
}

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
    // La imagen se pidió al abrir, a la par de los datos.
    expect(adelantarLaImagen).toHaveBeenCalledWith(ID)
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
    expect(adelantarLaImagen).not.toHaveBeenCalled()
  })
})

describe('<PanelDeCompartir>: el asistente de IA del texto', () => {
  it('sin configurar lo dice y no ofrece atajos ni instrucción', async () => {
    await abrirElTexto()
    expect(screen.getByText(/El asistente no está configurado\./)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Reescribir' })).toBeNull()
  })

  it('un atajo manda el texto completo y lo que vuelve reemplaza el del envío, con «Volver al texto base»', async () => {
    pedirLosDatos.mockResolvedValue({ ok: true, data: CON_ASISTENTE })
    generarTextoConElAsistente.mockResolvedValue({ data: { ok: true, data: { texto: 'Hola' } } })
    await abrirElTexto()
    fireEvent.click(screen.getByRole('button', { name: 'Para WhatsApp' }))
    await vi.waitFor(() => {
      expect(
        screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Texto para compartir' }).value,
      ).toBe('Hola')
    })
    expect(generarTextoConElAsistente).toHaveBeenCalledWith({
      cotizacionId: ID,
      atajoId: ATAJO.id,
      texto: 'Total: $ 1.300,00',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Volver al texto base' }))
    expect(
      screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Texto para compartir' }).value,
    ).toBe('Total: $ 1.300,00')
  })

  it('un error deja el texto y dice el motivo con lo que lo destraba', async () => {
    pedirLosDatos.mockResolvedValue({ ok: true, data: CON_ASISTENTE })
    generarTextoConElAsistente.mockResolvedValue({
      data: {
        ok: false,
        error: {
          codigo: 'regla',
          mensaje: 'La clave del asistente no es válida.',
          causa: 'reemplazar_la_clave',
        },
      },
    })
    await abrirElTexto()
    fireEvent.click(screen.getByRole('button', { name: 'Para WhatsApp' }))
    expect(await screen.findByText(/La clave del asistente no es válida\./)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Reemplazar la clave' })).toBeTruthy()
    expect(
      screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Texto para compartir' }).value,
    ).toBe('Total: $ 1.300,00')
  })
})

describe('<PanelDeCompartir>: los avisos', () => {
  it('de a uno y en orden: «Compartir igual» pasa al siguiente y deja el foco en el botón único (apagado, en el hueco)', async () => {
    pedirLosDatos.mockResolvedValue({
      ok: true,
      data: {
        ...DATOS_DE_PRUEBA,
        situacion: { ...DATOS_DE_PRUEBA.situacion, insignia: 'Inválida', vencida: true },
      },
    })
    abrir()
    expect(await screen.findByText('Esta cotización está marcada como inválida.')).toBeTruthy()
    expect(screen.queryByText(/Esta cotización venció/)).toBeNull()
    const hueco = document.querySelector('[data-aviso-de-compartir]')
    fireEvent.click(screen.getByRole('button', { name: 'Compartir igual' }))
    expect(await screen.findByText(/Esta cotización venció el/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Compartir igual' }))
    // En jsdom la imagen no llega y «Compartir» sigue apagado: el foco queda en el hueco.
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(hueco)
    })
    // El hueco sigue: lo que viene debajo no sube.
    expect(document.querySelector('[data-aviso-de-compartir]')).toBe(hueco)
    expect(screen.queryByRole('button', { name: 'Compartir igual' })).toBeNull()
  })
})

const MAS = 'Crear nueva cotización encima de esta'

describe('<PanelDeCompartir>: el «+» de cotizar encima', () => {
  it('va a la derecha del botón único, con su nombre y su título exactos; tocarlo cotiza encima', async () => {
    abrir()
    const mas = await screen.findByRole('button', { name: MAS })
    expect(mas.getAttribute('title')).toBe(MAS)
    const principal = document.getElementById('compartir-cotizacion-boton')
    expect(principal).not.toBeNull()
    // Después del botón único en el orden del documento (y del foco): a su derecha.
    expect(principal?.compareDocumentPosition(mas)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    fireEvent.click(mas)
    expect(cotizarEncima).toHaveBeenCalledTimes(1)
  })

  it('sin cotización (un vehículo sin ninguna) no se dibuja', async () => {
    pedirLosDatos.mockResolvedValue({ ok: true, data: { ...DATOS_DE_PRUEBA, encima: null } })
    abrir()
    await screen.findByText('Creado por Ana Pérez')
    expect(screen.queryByRole('button', { name: MAS })).toBeNull()
  })
})

describe('<PanelDeCompartir> con el Modo Live', () => {
  beforeEach(() => {
    document.documentElement.classList.add(CLASE_LIVE)
  })

  it('el «+» de cotizar encima no se dibuja', async () => {
    abrir()
    await screen.findByText('Creado por Ana Pérez')
    expect(screen.queryByRole('button', { name: MAS })).toBeNull()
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

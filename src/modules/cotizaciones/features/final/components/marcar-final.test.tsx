import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Permisos } from '@/shared/lib/permisos'
import type { CotizacionDeLaHoja } from '../../../entities/hoja-de-una-guardada'

const h = vi.hoisted(() => ({
  marcar: vi.fn(),
  refresh: vi.fn(),
  orden: [] as string[],
  toasts: {
    avisar: vi.fn(),
    avisarConDeshacer: vi.fn(),
    avisarError: vi.fn(),
    avisarExito: vi.fn(),
  },
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: h.refresh }) }))
vi.mock('../actions/marcar-final', () => ({ marcarFinal: h.marcar }))
vi.mock('@/shared/ui/toasts', () => h.toasts)

import { ConElMenu } from '../../hoja/components/menu-de-la-guardada/menu-de-la-guardada.soporte'
import type { EfectosDeMarcar } from '../../../entities/final/efectos'
import { marcarLaFinal } from '../hooks/marcar-la-final'
import { ContextoDeLasAyudasDeLaFinal } from './ayudas-de-la-final'
import { HUECOS_DE_FINAL_EN_LA_GUARDADA } from './huecos-en-la-guardada'
import { ID, LEAD, ORIGEN, OTRO_ORIGEN, VEHICULO, ayudas } from './marcar-final.soporte'

afterEach(cleanup)

const cotizacion = (cambios: Partial<CotizacionDeLaHoja> = {}): CotizacionDeLaHoja => ({
  id: ID,
  numero: 7,
  clase: 'preventa',
  version: 1,
  origenId: ORIGEN,
  leadId: '55555555-5555-4555-8555-555555555555',
  vehiculoId: '66666666-6666-4666-8666-666666666666',
  modoTc: null,
  verTotalBs: false,
  titulo: null,
  tituloManual: false,
  notas: null,
  tarjetaRetoques: null,
  creadoEn: '2026-11-01T10:00:00+00:00',
  actualizadoEn: '2026-11-07T11:00:00.123456+00:00',
  ...cambios,
})

const gestiona = (origenId: string | null = ORIGEN): Permisos =>
  [{ clave: 'cotizaciones.final.gestionar', origenId, alcance: 'todos' }] as Permisos

let actualizaciones: UrlUpdateEvent[] = []

function dibujar(
  opciones: {
    cotizacion?: CotizacionDeLaHoja
    puedeGuardar?: boolean
    permisos?: Permisos
    url?: string
    propios?: Partial<EfectosDeMarcar>
  } = {},
) {
  const { Principal, Acciones, BajoLaCabecera } = HUECOS_DE_FINAL_EN_LA_GUARDADA
  if (!Principal || !Acciones || !BajoLaCabecera) {
    throw new Error('El área final no llena sus lugares')
  }
  const props = {
    cotizacion: opciones.cotizacion ?? cotizacion(),
    puedeGuardar: opciones.puedeGuardar ?? true,
    vehiculo: null,
    permisos: opciones.permisos ?? gestiona(),
  }
  return render(
    <NuqsTestingAdapter
      searchParams={opciones.url ?? ''}
      onUrlUpdate={(evento) => {
        actualizaciones.push(evento)
      }}
    >
      <ContextoDeLasAyudasDeLaFinal.Provider value={ayudas(opciones.propios ?? {})}>
        <ConElMenu>
          <Principal {...props} />
          <Acciones {...props} />
          <BajoLaCabecera {...props} />
        </ConElMenu>
      </ContextoDeLasAyudasDeLaFinal.Provider>
    </NuqsTestingAdapter>,
  )
}

const marcar = () => screen.queryByRole('button', { name: 'Marcar final' })
const quitar = () => screen.queryByRole('button', { name: 'Quitar final…' })
const dialogo = () => screen.findByRole('dialog')
const botonDeConfirmar = (d: HTMLElement) =>
  [...d.querySelectorAll('button')].find(
    (b) => b.textContent === 'Marcar final',
  ) as HTMLButtonElement
const confirmar = async (veces = 1) => {
  const d = await dialogo()
  // Se enciende cuando llegan los efectos.
  await waitFor(() => expect(botonDeConfirmar(d).disabled).toBe(false))
  const boton = botonDeConfirmar(d)
  for (let i = 0; i < veces; i++) {
    fireEvent.click(boton)
  }
}

beforeEach(() => {
  h.marcar.mockReset()
  h.refresh.mockReset()
  h.orden.length = 0
  actualizaciones = []
  for (const f of Object.values(h.toasts)) f.mockReset()
  h.toasts.avisarExito.mockImplementation(() => h.orden.push('aviso'))
})

describe('«Marcar final» en la guardada: quién lo ve', () => {
  it('en una preventa, quien gestiona finales en su origen tiene el botón y no hay franja', () => {
    dibujar()
    expect(HUECOS_DE_FINAL_EN_LA_GUARDADA.Debajo).toBeUndefined()
    expect(marcar()).toBeTruthy()
    expect(quitar()).toBeNull()
    expect(document.querySelector('[data-franja-de-la-final]')).toBeNull()
  })

  it('una final trae la franja con «Quitar final…» y no «Marcar final»', () => {
    dibujar({ cotizacion: cotizacion({ clase: 'final' }) })
    expect(document.querySelector('[data-franja-de-la-final]')?.textContent).toContain(
      'Es la final. Para editarla, quítale la final.',
    )
    expect(quitar()).toBeTruthy()
    expect(marcar()).toBeNull()
  })

  it('una final sin la clave: la franja dice a quién pedirlo, sin botón', () => {
    dibujar({ cotizacion: cotizacion({ clase: 'final' }), permisos: [] as Permisos })
    expect(document.querySelector('[data-franja-de-la-final]')?.textContent).toContain(
      'Es la final: no se edita. Para quitarle la final, pídeselo a quien administra los roles.',
    )
    expect(quitar()).toBeNull()
  })

  it('nada sin la clave o con la clave de otro origen', () => {
    for (const permisos of [[] as Permisos, gestiona(OTRO_ORIGEN)]) {
      dibujar({ permisos })
      expect(marcar()).toBeNull()
      cleanup()
    }
  })
})

describe('el diálogo', () => {
  it('el botón escribe ?panel=marcar-final', async () => {
    dibujar()
    fireEvent.click(marcar() as HTMLElement)
    await waitFor(() => expect(actualizaciones.at(-1)?.queryString).toBe('?panel=marcar-final'))
  })

  it('con la URL abre con su título y dice en frases lo que pasa', async () => {
    dibujar({ url: '?panel=marcar-final' })
    const d = await dialogo()
    expect(d.textContent).toContain('Marcar como final la cotización n.º 7')
    expect(d.textContent).toContain(
      'Se marca lo guardado: lo que escribiste y no guardaste se pierde.',
    )
    await waitFor(() =>
      expect(d.textContent).toContain('Queda como la final y la aprobada de Hilux.'),
    )
    expect(d.textContent).toContain('Rosa pasa a ser cliente.')
    expect(d.querySelector('[data-falta]')).toBeNull()
  })

  it('entra: cierra la URL, después avisa, y recién ahí termina; una sola llamada', async () => {
    let responder: (valor: unknown) => void = () => undefined
    h.marcar.mockReturnValue(
      new Promise((r) => {
        responder = r
      }),
    )
    dibujar({ url: '?panel=marcar-final' })
    await confirmar(2)
    expect(h.marcar).toHaveBeenCalledTimes(1)
    expect(h.marcar).toHaveBeenCalledWith({ id: ID })
    responder({ data: { ok: true, data: null } })
    await waitFor(() => expect(h.toasts.avisarExito).toHaveBeenCalled())
    expect(h.toasts.avisarExito).toHaveBeenCalledWith(
      'Marcaste la n.º 7 como final. Si el vehículo tenía otras, están en tu papelera.',
      expect.objectContaining({ etiqueta: 'Ver la papelera' }),
    )
    await waitFor(() => expect(actualizaciones.at(-1)?.queryString).toBe(''))
  })

  it('`marcarLaFinal()` cierra la URL antes de avisar, y los dos antes de volver', async () => {
    h.marcar.mockResolvedValue({ data: { ok: true, data: null } })
    const vuelta = await marcarLaFinal({
      id: ID,
      numero: 7,
      cerrar: () => h.orden.push('cerrar'),
      verLaPapelera: () => undefined,
    })
    h.orden.push('volvio')
    expect(vuelta).toBeNull()
    expect(h.orden).toEqual(['cerrar', 'aviso', 'volvio'])
  })
})

describe('lo que le falta se elige en el diálogo', () => {
  it('sin lead ni vehículo: «Marcar final» se enciende al elegir los dos y viajan', async () => {
    h.marcar.mockResolvedValue({ data: { ok: true, data: null } })
    dibujar({
      url: '?panel=marcar-final',
      propios: { leadId: null, vehiculoId: null },
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Elegir la Hilux' }))
    expect(botonDeConfirmar(await dialogo()).disabled).toBe(true)
    fireEvent.click(await screen.findByRole('button', { name: 'Elegir a Rosa' }))
    await waitFor(async () => expect(botonDeConfirmar(await dialogo()).disabled).toBe(false))
    await confirmar()
    expect(h.marcar).toHaveBeenCalledWith({ id: ID, leadId: LEAD, vehiculoId: VEHICULO })
  })

  it('la base rechaza lo elegido: se marca su campo', async () => {
    h.marcar.mockResolvedValue({
      data: {
        ok: false,
        error: { codigo: 'regla', mensaje: 'Elige un lead tuyo.', causa: 'lead' },
      },
    })
    dibujar({ url: '?panel=marcar-final', propios: { leadId: null } })
    fireEvent.click(await screen.findByRole('button', { name: 'Elegir a Rosa' }))
    await waitFor(async () => expect(botonDeConfirmar(await dialogo()).disabled).toBe(false))
    await confirmar()
    const campo = await screen.findByRole('alert')
    expect(campo.textContent).toBe('Elige un lead tuyo.')
    expect(campo.closest('[data-falta]')?.getAttribute('data-falta')).toBe('Cliente')
  })

  it('con otra del vehículo con comprobante no se marca y dice por qué', async () => {
    dibujar({ url: '?panel=marcar-final', propios: { otraConComprobante: true } })
    const d = await dialogo()
    await waitFor(() => expect(d.textContent).toContain('anúlalo antes de marcar otra final.'))
    expect(botonDeConfirmar(d).disabled).toBe(true)
  })
})

describe('cuando no entra, el diálogo sigue abierto y lo dice', () => {
  it('un conflicto lo dice adentro, con «Recargar», y sigue abierto', async () => {
    h.marcar.mockResolvedValue({
      data: {
        ok: false,
        error: {
          codigo: 'conflicto',
          mensaje: 'La cotización cambió mientras la marcabas. Vuelve a intentarlo.',
        },
      },
    })
    dibujar({ url: '?panel=marcar-final' })
    await confirmar()
    const d = await dialogo()
    await waitFor(() =>
      expect(d.textContent).toContain(
        'La cotización cambió mientras la marcabas. Vuelve a intentarlo.',
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Recargar' }))
    expect(h.refresh).toHaveBeenCalled()
    expect(h.toasts.avisarExito).not.toHaveBeenCalled()
  })

  it('el 23505 del índice dice que otra ya es la final, nunca el genérico', async () => {
    h.marcar.mockResolvedValue({
      data: {
        ok: false,
        error: { codigo: 'duplicado', mensaje: 'Ya existe un registro con esos datos.' },
      },
    })
    dibujar({ url: '?panel=marcar-final' })
    await confirmar()
    const d = await dialogo()
    await waitFor(() =>
      expect(d.textContent).toContain(
        'Otra cotización de este vehículo ya es la final. Recarga para verla.',
      ),
    )
    expect(d.textContent).not.toContain('Ya existe un registro')
    expect(screen.getByRole('button', { name: 'Recargar' })).toBeTruthy()
  })

  it('una regla dice el texto de la base, sin «Recargar»', async () => {
    h.marcar.mockResolvedValue({
      data: {
        ok: false,
        error: {
          codigo: 'regla',
          mensaje:
            'Este vehículo está vinculado a otro lead. Desvincúlalo antes de marcar la final.',
        },
      },
    })
    dibujar({ url: '?panel=marcar-final' })
    await confirmar()
    const d = await dialogo()
    await waitFor(() =>
      expect(d.textContent).toContain('Este vehículo está vinculado a otro lead.'),
    )
    expect(screen.queryByRole('button', { name: 'Recargar' })).toBeNull()
  })

  it('un error que no sabemos si entró pide recargar', async () => {
    h.marcar.mockResolvedValue({
      data: {
        ok: false,
        error: { codigo: 'inesperado', mensaje: 'Algo falló de nuestro lado.' },
      },
    })
    dibujar({ url: '?panel=marcar-final' })
    await confirmar()
    const d = await dialogo()
    await waitFor(() =>
      expect(d.textContent).toContain('No sabemos si se marcó: recarga para verlo.'),
    )
  })
})

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProveedorAtajos } from '@/shared/ui/atajos'
import type { OrigenResumen } from '@/modules/origenes/client'
import type { Resultado } from '@/shared/lib/errores'
import type { AltaParaCrear } from '../../../entities/alta-por-origen'
import type { AltaDelPanel } from '../alta-del-panel'
import { AltaAlCotizar } from './alta-al-cotizar'

vi.mock('server-only', () => ({}))
const crear = vi.fn()
vi.mock('../../alta/hooks/use-vehiculos', () => ({
  useVehiculos: () => ({ crear, guardar: vi.fn(), enCurso: false }),
}))
const exito = vi.fn()
vi.mock('@/shared/ui/toasts', () => ({
  avisar: vi.fn(),
  avisarExito: (...args: unknown[]) => exito(...args),
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/cotizaciones/nuevo',
  useSearchParams: () => new URLSearchParams(),
}))

const ORIGEN: OrigenResumen = {
  id: '00000000-0000-4000-8000-0000000000aa',
  nombre: 'Corea',
  color: '#000000',
  activo: true,
  sustantivo: 'vehículo',
  genero: 'm',
  tipo: 'manual',
  usaRepuestos: true,
}
const ALTA: AltaDelPanel = {
  origen: ORIGEN,
  apibara: { activa: false, puedeConfigurar: false },
  campoActivoPropio: null,
}
// El acomodo y el campo activo del origen los lee `leerAltaDelOrigen()` al abrirse (su prueba es la de la lectura): aquí se dice qué devuelve.
const DE_FABRICA: AltaParaCrear = {
  acomodo: { estado: 'fabrica' },
  campoActivo: null,
  enlacesPorAlta: 1,
}
let altaLeida: Promise<Resultado<AltaParaCrear>> = Promise.resolve({ ok: true, data: DE_FABRICA })
vi.mock('../../../composicion.client', async () => ({
  ...(await vi.importActual<Record<string, unknown>>('../../../composicion.client')),
  leerAltaDelOrigen: () => altaLeida,
  altaDelOrigenEnMemoria: () => null,
}))
// El layout lo lee `useLayoutActivo()` de `origenes` (su prueba es la de ese hook): aquí se le dice en qué estado está.
const LISTO = { estado: 'listo', layout: { campos: [], categorias: [], datosClave: [] } } as const
let layoutLeido: { estado: string; [clave: string]: unknown } = LISTO
const reintentar = vi.fn()
const pedidoDelLayout = vi.fn()
vi.mock('@/modules/origenes/client', async () => ({
  ...(await vi.importActual<Record<string, unknown>>('@/modules/origenes/client')),
  useLayoutActivo: (origenId: string) => {
    pedidoDelLayout(origenId)
    return { leido: layoutLeido, reintentar }
  },
}))
const NUEVO = '00000000-0000-4000-8000-000000000012'

beforeEach(() => {
  layoutLeido = LISTO
  altaLeida = Promise.resolve({ ok: true, data: DE_FABRICA })
  crear.mockResolvedValue({ ok: true, data: { id: NUEVO, numero: 12 } })
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})

function dibujar({ alta = ALTA, url = '?origen=o&panel=nuevo-vehiculo' } = {}) {
  const acciones = { alCerrar: vi.fn(), alConsultado: vi.fn() }
  const cambios: UrlUpdateEvent[] = []
  render(
    <NuqsTestingAdapter searchParams={url} onUrlUpdate={(cambio) => cambios.push(cambio)} hasMemory>
      <ProveedorAtajos>
        <AltaAlCotizar
          abierto
          alta={alta}
          consultar={false}
          claveDeLaUrl="vehiculo"
          focoAlCerrar={false}
          {...acciones}
        />
      </ProveedorAtajos>
    </NuqsTestingAdapter>,
  )
  return { ...acciones, cambios }
}

const boton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Crear vehículo' })

async function montar(opciones: Parameters<typeof dibujar>[0] = {}) {
  const acciones = dibujar(opciones)
  await waitFor(() => expect(boton().disabled).toBe(false))
  return acciones
}

const escribirElTitulo = (titulo: string) => {
  fireEvent.change(screen.getByLabelText(/^Título/), { target: { value: titulo } })
}

const conLinea = (enLinea: boolean) => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(enLinea)
  act(() => {
    window.dispatchEvent(new Event(enLinea ? 'online' : 'offline'))
  })
}

describe('AltaAlCotizar', () => {
  it('es el modal del alta del origen, sin «Vehículo creado»', async () => {
    await montar()
    expect(screen.getByRole('dialog', { name: 'Nuevo vehículo' }).textContent).toContain('Corea')
  })

  it('crea con el permiso de cotizar, avisa sin acción y la hoja elige el nuevo sin guardar nada más', async () => {
    const { cambios } = await montar()
    escribirElTitulo('Ford Bronco 2024')
    fireEvent.click(boton())
    await waitFor(() => expect(cambios.at(-1)?.queryString).toMatch(/^\?origen=o&vehiculo=/))
    expect(cambios.at(-1)?.options).toMatchObject({ history: 'replace', shallow: false })
    const pedido = crear.mock.calls[0]?.[0] as { id: string; origenId: string; contexto: string }
    expect(pedido).toMatchObject({ origenId: ORIGEN.id, contexto: 'cotizar' })
    expect(cambios.at(-1)?.queryString).toBe(`?origen=o&vehiculo=${pedido.id}`)
    expect(exito).toHaveBeenCalledWith('Vehículo #12 creado', undefined)
  })

  it('Ctrl+S también crea y elige', async () => {
    const { cambios } = await montar()
    escribirElTitulo('Ford Bronco 2024')
    fireEvent.keyDown(window, { key: 's', ctrlKey: true })
    await waitFor(() => expect(cambios.at(-1)?.queryString).toMatch(/^\?origen=o&vehiculo=/))
  })

  it('un VIN buscado llega puesto y «Cancelar» no pregunta; un nombre no se precarga', async () => {
    const { alCerrar } = await montar({
      url: '?origen=o&panel=nuevo-vehiculo&buscar=1FMDE5BH9RLA12345',
    })
    expect(screen.getByLabelText<HTMLInputElement>(/^VIN/).value).toBe('1FMDE5BH9RLA12345')
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(alCerrar).toHaveBeenCalledOnce()
    cleanup()
    await montar({ url: '?origen=o&panel=nuevo-vehiculo&buscar=Bronco' })
    expect(screen.getByLabelText<HTMLInputElement>(/^Título/).value).toBe('')
  })

  it('un rechazo deja el modal abierto con lo tipeado y su motivo', async () => {
    crear.mockResolvedValue({
      ok: false,
      error: { codigo: 'conflicto', mensaje: 'Ya hay un vehículo con ese VIN.' },
    })
    const { cambios } = await montar()
    escribirElTitulo('Ford Bronco 2024')
    fireEvent.click(boton())
    expect(await screen.findByText('Ya hay un vehículo con ese VIN.')).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>(/^Título/).value).toBe('Ford Bronco 2024')
    expect(cambios).toHaveLength(0)
  })

  it('sin conexión el botón está apagado, dice por qué y Ctrl+S no crea', async () => {
    await montar()
    escribirElTitulo('Ford Bronco 2024')
    conLinea(false)
    expect(boton().disabled).toBe(true)
    const motivo = document.getElementById(boton().getAttribute('aria-describedby') ?? '')
    expect(motivo?.textContent).toBe('Sin conexión: se puede crear cuando vuelva la red.')
    expect(screen.queryByText(/se guarda cuando vuelva/)).toBeNull()
    fireEvent.keyDown(window, { key: 's', ctrlKey: true })
    expect(crear).not.toHaveBeenCalled()
    conLinea(true)
    expect(boton().disabled).toBe(false)
    expect(crear).not.toHaveBeenCalled()
  })
})

describe('AltaAlCotizar: mientras abre', () => {
  it('abre con el foco en el campo activo: el del origen, o el de la persona si eligió uno', async () => {
    altaLeida = Promise.resolve({ ok: true, data: { ...DE_FABRICA, campoActivo: 'marca' } })
    await montar()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/^Marca/)))
    cleanup()
    await montar({ alta: { ...ALTA, campoActivoPropio: 'vin' } })
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/^VIN/)))
  })

  it('mientras lee el layout dice que carga, con el botón apagado, y deja cancelar', () => {
    layoutLeido = { estado: 'cargando' }
    const { alCerrar } = dibujar()
    expect(screen.getByLabelText('Cargando el formulario')).toBeTruthy()
    expect(boton().disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(alCerrar).toHaveBeenCalledOnce()
    expect(pedidoDelLayout).toHaveBeenCalledWith(ORIGEN.id)
  })

  it('si el layout no llega ofrece reintentar, y cancelar', () => {
    layoutLeido = { estado: 'error', error: { codigo: 'inesperado', mensaje: 'No se pudo.' } }
    const { alCerrar } = dibujar()
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(reintentar).toHaveBeenCalledOnce()
    expect(boton().disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(alCerrar).toHaveBeenCalledOnce()
  })
})

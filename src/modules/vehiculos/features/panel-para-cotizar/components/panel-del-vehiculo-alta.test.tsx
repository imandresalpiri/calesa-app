import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NuqsTestingAdapter } from 'nuqs/adapters/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProveedorAtajos } from '@/shared/ui/atajos'
import type { AltaDelPanel } from '../alta-del-panel'
import type { VehiculoDelPanel } from '../../../entities/panel-para-cotizar'
import { PanelDelVehiculo } from './panel-del-vehiculo'

// Lo que el panel ofrece crear: «+», «Traer», Enter y los avisos de un enlace. El alta (su modal) se prueba en `alta-al-cotizar.test.tsx`.
const alCrear = vi.fn()
// La action del dato del vehículo importa el servidor: aquí no se elige ningún dato.
vi.mock('../actions/guardar-dato-del-vehiculo', () => ({ guardarDatoDelVehiculo: {} }))
vi.mock('next/navigation', () => ({
  usePathname: () => '/cotizaciones/nuevo',
  useSearchParams: () => new URLSearchParams('origen=o&lead=l&panel=vehiculo'),
}))

const OTRO = '00000000-0000-4000-8000-000000000002'
const vehiculo = (id: string, titulo: string): VehiculoDelPanel => ({
  id,
  numero: 3,
  titulo,
  anio: 2020,
  lote: '77',
  precio: null,
  creadoEn: '2026-10-01T08:00:00Z',
  cotizadoEn: '2026-10-29T08:00:00Z',
  cierreSubastaEn: null,
  situacion: 'fase',
  portadaRuta: null,
})
let filas = [vehiculo(OTRO, 'Civic otro')]
vi.mock('../../../composicion.client', () => ({
  leerListaDelPanel: () =>
    Promise.resolve({ ok: true, data: { filas, siguiente: null, anterior: null } }),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  filas = [vehiculo(OTRO, 'Civic otro')]
})

const URL_BASE = '?origen=o&lead=l&panel=vehiculo'
function montar({ esSubasta = true, url = URL_BASE, alta = null as AltaDelPanel | null } = {}) {
  render(
    <NuqsTestingAdapter searchParams={url} hasMemory>
      <ProveedorAtajos>
        <PanelDelVehiculo
          abierto
          alCerrar={vi.fn()}
          origenId="o"
          esSubasta={esSubasta}
          elegido={null}
          alta={alta}
          alCrear={alta === null ? null : alCrear}
          claveDeLaUrl="vehiculo"
          historial={null}
        />
      </ProveedorAtajos>
    </NuqsTestingAdapter>,
  )
}

const ALTA_DE_SUBASTA: AltaDelPanel = {
  origen: {
    id: 'o',
    nombre: 'Copart USA',
    color: '#000000',
    activo: true,
    sustantivo: 'vehículo',
    genero: 'm',
    tipo: 'subasta',
    usaRepuestos: true,
  },
  apibara: { activa: true, puedeConfigurar: false },
  campoActivoPropio: null,
}
const ALTA_MANUAL: AltaDelPanel = {
  ...ALTA_DE_SUBASTA,
  origen: { ...ALTA_DE_SUBASTA.origen, tipo: 'manual' },
}
const ENLACE = 'https://www.copart.com/lot/58540656/clean-title-2024-ford-bronco-big-bend'

describe('PanelDelVehiculo: lo que ofrece crear', () => {
  it('«+» pide el alta con lo tipeado, sin traer nada', async () => {
    montar({ alta: ALTA_DE_SUBASTA, url: `${URL_BASE}&buscar=Civic` })
    fireEvent.click(await screen.findByRole('button', { name: 'Crear vehículo' }))
    expect(alCrear).toHaveBeenCalledWith({ texto: 'Civic', traer: false })
  })

  it('sin `alta` no hay «+»', async () => {
    montar()
    expect(await screen.findByText('Civic otro')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Crear vehículo' })).toBeNull()
  })

  it('un lote se busca y se puede traer: «Traer» pide el alta consultando', async () => {
    montar({ alta: ALTA_DE_SUBASTA, url: `${URL_BASE}&buscar=58540656` })
    fireEvent.click(await screen.findByRole('button', { name: 'Traer el lote 58540656' }))
    expect(alCrear).toHaveBeenCalledWith({ texto: '58540656', traer: true })
  })
})

describe('PanelDelVehiculo: Enter y los enlaces', () => {
  it('Enter con un enlace de la subasta lo trae sin esperar a la URL', async () => {
    montar({ alta: ALTA_DE_SUBASTA })
    const campo = await screen.findByRole('searchbox')
    fireEvent.change(campo, { target: { value: ENLACE } })
    fireEvent.keyDown(campo, { key: 'Enter' })
    expect(alCrear).toHaveBeenCalledWith({ texto: ENLACE, traer: true })
  })

  it('Enter con un lote que ya aparece en los resultados no trae (cada consulta gasta cuota)', async () => {
    montar({ alta: ALTA_DE_SUBASTA, url: `${URL_BASE}&buscar=58540656` })
    await screen.findByText('Civic otro')
    fireEvent.keyDown(screen.getByRole('searchbox'), { key: 'Enter' })
    expect(alCrear).not.toHaveBeenCalled()
  })

  it('Enter con un lote cuya búsqueda volvió vacía lo trae', async () => {
    filas = []
    montar({ alta: ALTA_DE_SUBASTA, url: `${URL_BASE}&buscar=58540656` })
    await screen.findByText(/Ningún vehículo de este origen tiene «58540656»/)
    fireEvent.keyDown(screen.getByRole('searchbox'), { key: 'Enter' })
    expect(alCrear).toHaveBeenCalledWith({ texto: '58540656', traer: true })
  })

  it('Enter con un nombre no hace nada', async () => {
    montar({ alta: ALTA_DE_SUBASTA, url: `${URL_BASE}&buscar=Civic` })
    await screen.findByText('Civic otro')
    fireEvent.keyDown(screen.getByRole('searchbox'), { key: 'Enter' })
    expect(alCrear).not.toHaveBeenCalled()
  })

  it('un enlace que no se puede traer dice por qué y deja las pestañas', async () => {
    montar({ alta: null, url: `${URL_BASE}&buscar=${encodeURIComponent(ENLACE)}` })
    expect(
      await screen.findByText(
        'No puedes dar de alta en este origen: busca el vehículo por nombre, VIN o lote.',
      ),
    ).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Últ. cotización' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Traer/ })).toBeNull()
    cleanup()
    montar({
      alta: ALTA_MANUAL,
      esSubasta: false,
      url: `${URL_BASE}&buscar=${encodeURIComponent(ENLACE)}`,
    })
    expect(await screen.findByText(/Este origen no trae vehículos de una subasta/)).toBeTruthy()
    cleanup()
    montar({
      alta: { ...ALTA_DE_SUBASTA, apibara: { activa: false, puedeConfigurar: false } },
      url: `${URL_BASE}&buscar=${encodeURIComponent(ENLACE)}`,
    })
    expect(await screen.findByText(/La consulta de subastas está apagada/)).toBeTruthy()
  })
})

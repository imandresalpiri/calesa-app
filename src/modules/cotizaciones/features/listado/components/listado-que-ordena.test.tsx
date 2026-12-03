import { cleanup, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { EsquemaDeFiltros } from '@/shared/lib/filtros'
import { render } from '../../hoja/components/render-con-url.soporte'
import { ListadoDeCotizaciones } from './listado-de-cotizaciones'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/cotizaciones',
}))
// Las vistas guardadas traen las actions de `equipo` (de servidor): acá no se llaman.
vi.mock('server-only', () => ({}))
vi.mock('./diferidos', () => ({
  ResumenDeCotizacionDiferido: () => null,
  VistasDeCotizacionesDiferido: () => null,
}))

beforeAll(() => {
  // jsdom no trae matchMedia: se prueba como una pantalla angosta.
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
})
afterEach(cleanup)

const ESQUEMA: EsquemaDeFiltros = { busqueda: { clave: 'q', etiqueta: 'Buscar' }, filtros: [] }
const VACIA = { filas: [], siguiente: null, anterior: null, cortada: null }
const base = {
  esquema: ESQUEMA,
  pagina: VACIA,
  vistaPreferida: null,
  agruparPedido: true,
  rutaDeClientes: null,
  filtrosDelGrupo: {},
  porPagina: { valor: 25, opciones: [25, 50] },
  origenes: [],
  origenActual: null,
  sinTodos: false,
  rutaDeNueva: null,
  delServidor: null,
  acotada: false,
  orden: null as { cumplen: number } | null,
  vistas: [],
}

const VEHICULO = '00000000-0000-4000-8000-0000000000ee'
const cotizacion = (numero: number, vehiculoId: string | null) => ({
  id: `00000000-0000-4000-8000-${String(numero).padStart(12, '0')}`,
  numero,
  origenId: 'o1',
  leadId: null,
  vehiculoId,
  creadoPor: '00000000-0000-4000-8000-0000000000cc',
  clase: 'preventa' as const,
  estado: 'activa' as const,
  titulo: null,
  totalBase: 100,
  monedaMostrar: null,
  creadoEn: '2026-11-14T10:00:00.000001+00:00',
  venceEl: '2026-11-21',
  vencida: false,
  privada: false,
  cliente: null,
  vehiculo: null,
  autor: 'Ana',
  aprobada: false,
  modo: null,
})
const sola = (numero: number) => {
  const una = cotizacion(numero, null)
  return {
    tipo: 'suelta' as const,
    ordenEn: una.creadoEn,
    ordenId: una.id,
    cotizacion: una,
  }
}
const grupo = (numero: number, n: number) => {
  const cabeza = cotizacion(numero, VEHICULO)
  return {
    tipo: 'grupo' as const,
    ordenEn: cabeza.creadoEn,
    ordenId: cabeza.id,
    vehiculoId: VEHICULO,
    cabeza,
    conteo: { n, hayMas: false },
  }
}

const separadores = () => [...document.querySelectorAll('[data-separador="no-cumplen"]')]

describe('ListadoDeCotizaciones si los filtros ordenan', () => {
  it('si los filtros ordenan, una línea separa a las que no cumplen; filtrando o si todas cumplen, no', () => {
    const pagina = { ...VACIA, filas: [sola(1), grupo(2, 3), sola(3)] }

    const { rerender } = render(
      <ListadoDeCotizaciones {...base} pagina={pagina} orden={{ cumplen: 2 }} />,
    )
    expect(separadores()).toHaveLength(1)
    expect(
      [...(separadores()[0]?.parentElement?.children ?? [])].indexOf(separadores()[0] as Element),
    ).toBe(2)
    expect(screen.queryByText('Ninguna cumple los filtros')).toBeNull()
    rerender(<ListadoDeCotizaciones {...base} pagina={pagina} orden={{ cumplen: 3 }} />)
    expect(separadores()).toHaveLength(0)
    rerender(<ListadoDeCotizaciones {...base} pagina={pagina} />)
    expect(separadores()).toHaveLength(0)
  })

  it('«Ninguna cumple los filtros» sólo al principio y habiendo mirado todo', () => {
    const aviso = () => screen.queryByText('Ninguna cumple los filtros')
    const pagina = { ...VACIA, filas: [sola(1)] }
    const ordena = { ...base, orden: { cumplen: 0 } }
    const { rerender } = render(<ListadoDeCotizaciones {...ordena} pagina={pagina} />)
    expect(aviso()).not.toBeNull()
    expect(separadores()).toHaveLength(1)
    rerender(<ListadoDeCotizaciones {...ordena} pagina={{ ...pagina, anterior: 'x' }} />)
    expect(aviso(), 'una página del resto no es el principio').toBeNull()
    rerender(<ListadoDeCotizaciones {...ordena} pagina={{ ...pagina, cortada: 'x' }} />)
    expect(aviso(), 'con «Seguir buscando» no se miró todo').toBeNull()
    rerender(<ListadoDeCotizaciones {...ordena} />)
    expect(aviso(), 'sin filas, el vacío de la lista').toBeNull()
  })
})

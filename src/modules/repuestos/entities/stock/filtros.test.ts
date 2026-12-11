import { describe, expect, it } from 'vitest'
import { leerFiltros } from '@/shared/lib/filtros'
import {
  buscarEnLaPagina,
  buscaEnLaPagina,
  esquemaDelStock,
  pedidoDelStock,
  stockFiltrado,
} from './filtros'
import type { FilaDeStock } from './listado'

const FASES = [
  { id: '00000000-0000-4000-8000-0000000000a1', nombre: 'Bodega Don Juan', color: '#336699' },
  { id: '00000000-0000-4000-8000-0000000000a2', nombre: 'Santa Cruz', color: '#996633' },
]
const AHORA = new Date('2026-12-11T12:00:00.000Z')
const ESQUEMA = esquemaDelStock(FASES)

const FILA: FilaDeStock = {
  id: '00000000-0000-4000-8000-000000000001',
  descripcion: 'Faro izquierdo',
  stockCantidad: 2,
  enStockDesde: '2026-11-12T13:17:49.123456+00:00',
  proyectoId: '00000000-0000-4000-8000-000000000002',
  proyectoNumero: 14,
  proyectoCerradoEn: null,
  vehiculoId: null,
  vehiculoTitulo: null,
  vehiculoEtiqueta: 'Camión',
  vehiculoVin: 'RPSVXN00000000001',
  clienteNombre: 'Rosa Pérez',
  clienteOculto: false,
  precioCliente: 350,
  moneda: 'USD',
  faseId: FASES[0]?.id ?? null,
  faseNombre: 'Bodega Don Juan',
  faseColor: '#336699',
  tipoPieza: 'Faro',
  condicion: 'Usado',
  notas: 'vender',
}

const pedido = (parametros: Record<string, string>) =>
  pedidoDelStock(leerFiltros(ESQUEMA, parametros), FASES, AHORA)

describe('el pedido del stock', () => {
  it('sin filtros no acota nada', () => {
    expect(pedido({})).toEqual({ fase: null, antesDe: null })
    expect(stockFiltrado(pedido({}))).toBe(false)
  })

  it('«Dónde está» pasa la fase del flujo; una que no es de este flujo no filtra', () => {
    expect(pedido({ fase: FASES[1]?.id ?? '' }).fase).toBe(FASES[1]?.id)
    expect(pedido({ fase: '00000000-0000-4000-8000-0000000000ff' }).fase).toBeNull()
    expect(pedido({ fase: 'cualquiera' }).fase).toBeNull()
  })

  it('«Más de 30 días» es antes de hoy menos 30 días', () => {
    const p = pedido({ antiguedad: 'mas-de-30' })
    expect(p.antesDe).toBe('2026-11-11T12:00:00.000Z')
    expect(stockFiltrado(p)).toBe(true)
  })

  it('una antigüedad desconocida no filtra', () => {
    expect(pedido({ antiguedad: 'ayer' }).antesDe).toBeNull()
  })
})

describe('la búsqueda sobre la página cargada', () => {
  const OTRA: FilaDeStock = {
    ...FILA,
    id: '00000000-0000-4000-8000-000000000009',
    descripcion: 'Bomba de agua',
    tipoPieza: 'Bomba',
    clienteNombre: null,
    vehiculoVin: null,
    notas: null,
  }
  const filas = [FILA, OTRA]

  it('con menos de 3 letras no filtra', () => {
    expect(buscaEnLaPagina('fa')).toBe(false)
    expect(buscarEnLaPagina(filas, 'fa')).toHaveLength(2)
  })

  it('busca en repuesto, VIN, cliente y observaciones, sin tildes ni mayúsculas', () => {
    expect(buscarEnLaPagina(filas, 'FARO')).toEqual([FILA])
    expect(buscarEnLaPagina(filas, 'rpsvxn')).toEqual([FILA])
    expect(buscarEnLaPagina(filas, 'perez')).toEqual([FILA])
    expect(buscarEnLaPagina(filas, 'vender')).toEqual([FILA])
    expect(buscarEnLaPagina(filas, 'bomba')).toEqual([OTRA])
  })

  it('todas las palabras deben estar', () => {
    expect(buscarEnLaPagina(filas, 'faro rosa')).toEqual([FILA])
    expect(buscarEnLaPagina(filas, 'faro bomba')).toEqual([])
  })
})

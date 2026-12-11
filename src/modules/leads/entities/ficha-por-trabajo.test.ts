import { describe, expect, it } from 'vitest'
import type { Permisos } from '@/shared/lib/permisos'
import { fichaPorTrabajoDesde, lineaDeLaRazon, puedeAbrirPorTrabajo } from './ficha-por-trabajo'

const ID = '4a1f5b0e-6f0a-4f6e-9a55-1b6e2a1f0c11'
const OTRO = '22222222-2222-4222-8222-222222222222'

const CRUDA = {
  estado: 'lead',
  razon: 'logistica',
  id: ID,
  nombre: 'Ana Rojas',
  numero_propio: 12,
  numero_propio_creador: 'Berta',
  telefono: '59170011002',
  telefono_cc: '+591',
  tipo_lead_id: OTRO,
  origen_lead_id: null,
  atributos: { ciudad: 'La Paz' },
  creado_en: '2026-10-14T10:00:00+00:00',
  tiene_nombre: 'Berta',
  telefonos: [{ id: OTRO, telefono: '59170011003', etiqueta: 'Casa' }],
}

describe('fichaPorTrabajoDesde', () => {
  it('lee lo que entrega lead_ficha_por_trabajo()', () => {
    expect(fichaPorTrabajoDesde(CRUDA)).toEqual({
      estado: 'lead',
      razon: 'logistica',
      id: ID,
      nombre: 'Ana Rojas',
      numeros: { numero: null, numeroPropio: 12, creadorDelPropio: 'Berta' },
      telefono: '59170011002',
      telefonoCc: '+591',
      telefonos: [{ id: OTRO, telefono: '59170011003', etiqueta: 'Casa' }],
      tipoLeadId: OTRO,
      origenId: null,
      atributos: { ciudad: 'La Paz' },
      creadoEn: '2026-10-14T10:00:00+00:00',
      tieneNombre: 'Berta',
    })
    expect(fichaPorTrabajoDesde({ estado: 'no_disponible' })).toEqual({ estado: 'no_disponible' })
  })

  it.each([
    ['una razón que no existe', { ...CRUDA, razon: 'cartera' }],
    ['un estado que no existe', { ...CRUDA, estado: 'otro' }],
    ['sin el teléfono', { ...CRUDA, telefono: undefined }],
    ['nada', null],
  ])('otra forma (%s) es nula, nunca un «no disponible»', (_caso, crudo) => {
    expect(fichaPorTrabajoDesde(crudo)).toBeNull()
  })
})

describe('lineaDeLaRazon', () => {
  it('dice el trabajo por el que se ve', () => {
    expect(lineaDeLaRazon('logistica')).toBe('Lo ves porque trabajas su vehículo en logística')
    expect(lineaDeLaRazon('repuestos')).toBe('Lo ves porque trabajas su proyecto de repuestos')
  })
})

describe('puedeAbrirPorTrabajo', () => {
  const con = (clave: Permisos[number]['clave']): Permisos => [
    { clave, origenId: null, alcance: 'todos' },
  ]
  it('con cualquiera de las dos claves; ni ver leads ni ver los teléfonos alcanza', () => {
    expect(puedeAbrirPorTrabajo(con('logistica.cliente.ver'))).toBe(true)
    expect(puedeAbrirPorTrabajo(con('repuestos.cliente.ver'))).toBe(true)
    expect(puedeAbrirPorTrabajo(con('logistica.cliente_telefonos.ver'))).toBe(false)
    expect(puedeAbrirPorTrabajo(con('leads.ver'))).toBe(false)
    expect(puedeAbrirPorTrabajo([])).toBe(false)
  })
})

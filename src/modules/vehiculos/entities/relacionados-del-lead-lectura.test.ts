import { describe, expect, it } from 'vitest'
import { TOPE_DEL_CONTEO_EN_LA_BUSQUEDA } from './relacionados'
import { paginaDeVehiculosDesde, relacionadosDelLeadDesde } from './relacionados-del-lead-lectura'

const V = '00000000-0000-4000-8000-0000000000b1'
const L = '00000000-0000-4000-8000-0000000000c1'
const O = '00000000-0000-4000-8000-0000000000a1'

const grupo = (filas: object[], leidos = filas.length, ocultos = 0) => ({ filas, leidos, ocultos })

const vehiculo = (extra: object = {}) => ({
  id: V,
  numero: 9,
  titulo: 'Toyota Hilux',
  actualizado_en: '2026-11-14T10:00:00+00:00',
  origen_id: O,
  origen_nombre: 'USA',
  portada: null,
  situacion: 'fase',
  fase: { nombre: 'En puerto', color: '#1f6feb' },
  editable: false,
  ...extra,
})

describe('relacionadosDelLeadDesde', () => {
  it('arma los grupos de vehículos y la bandera de la cartera', () => {
    const r = relacionadosDelLeadDesde(L, {
      puedo_actuar: false,
      vinculados: grupo([vehiculo({ desde: '2026-10-01T00:00:00+00:00' })]),
      interesados: grupo([], 3, 3),
      cotizados: null,
    })
    expect(r?.puedoActuar).toBe(false)
    expect(r?.grupos.vinculado.filas[0]?.contraparte).toMatchObject({
      vehiculoId: V,
      titulo: 'Toyota Hilux',
      origenId: O,
      situacion: 'fase',
      fase: { nombre: 'En puerto', color: '#1f6feb' },
    })
    expect(r?.grupos.interesado).toMatchObject({
      ocultos: 3,
      conteo: { n: 3, hayMas: false },
      filas: [],
    })
    expect(r?.grupos.cotizado).toBeNull()
  })

  it('con término, el conteo se acota a 10: una ventana de 11 es «10+» y hay más', () => {
    const fila = vehiculo({ creado_en: '2026-11-01T00:00:00+00:00', nota: null, por_nombre: null })
    const crudo = {
      puedo_actuar: true,
      vinculados: grupo([]),
      interesados: grupo([fila, fila, fila], 11, 0),
      cotizados: { ...grupo([], 0, 0), ventana_llena: false },
    }
    expect(
      relacionadosDelLeadDesde(L, crudo, TOPE_DEL_CONTEO_EN_LA_BUSQUEDA)?.grupos.interesado,
    ).toMatchObject({ conteo: { n: 10, hayMas: true }, ocultos: 0, hayMas: true })
    expect(relacionadosDelLeadDesde(L, crudo)?.grupos.interesado.conteo).toEqual({
      n: 11,
      hayMas: false,
    })
  })
})

describe('paginaDeVehiculosDesde', () => {
  it('lee las filas de vehículos; una sin su detalle rompe la forma', () => {
    const pagina = paginaDeVehiculosDesde('vinculado', {
      filas: [vehiculo({ desde: '2026-10-01T00:00:00+00:00' })],
      cortada: false,
    })
    expect(pagina?.filas[0]?.contraparte.vehiculoId).toBe(V)
    expect(pagina?.siguiente).toBeNull()
    expect(paginaDeVehiculosDesde('interesado', { filas: [vehiculo()], cortada: false })).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { itemsResueltosDesde, nombreDelValorResuelto } from './resuelta'

const PROYECTO = '11111111-1111-4111-8111-111111111111'
const ITEM = '22222222-2222-4222-8222-222222222222'
const TALLER = '33333333-3333-4333-8333-333333333333'
const BODEGA = '44444444-4444-4444-8444-444444444444'
const TRANSPORTE = '55555555-5555-4555-8555-555555555555'
const CONTENEDOR = '66666666-6666-4666-8666-666666666666'
const EMBARQUE = '77777777-7777-4777-8777-777777777777'
const FASE = '88888888-8888-4888-8888-888888888888'
const VERSION = '2026-12-11T15:00:00.123456+00:00'

const sinValores = {
  tipo_pieza: null,
  condicion: null,
  pais_origen: null,
  modo_transporte: null,
  taller: null,
  bodega: null,
}

const item = (cambios: Record<string, unknown> = {}) => ({
  id: ITEM,
  proyecto_id: PROYECTO,
  descripcion: 'Faro delantero',
  tipo_pieza_id: null,
  condicion_id: null,
  pais_origen_id: null,
  modo_transporte_id: null,
  cantidad: 1,
  stock_cantidad: 0,
  precio_cliente: 120.5,
  moneda: 'USD',
  tracking: '9234690365070800229791',
  notas: null,
  en_stock_desde: null,
  actualizado_en: VERSION,
  pedido_el: null,
  taller_id: null,
  bodega_id: null,
  numero_de_orden: null,
  fase_desde: null,
  fase: null,
  valores: sinValores,
  transporte: null,
  ...cambios,
})

const lectura = (items: unknown[], proyecto: Record<string, unknown> = {}) => ({
  proyecto: {
    id: PROYECTO,
    actualizado_en: VERSION,
    ap_vence_el: null,
    llegada_del_vehiculo: null,
    ...proyecto,
  },
  items,
})

const conTodo = lectura(
  [
    item({
      pedido_el: '2026-11-03',
      taller_id: TALLER,
      bodega_id: BODEGA,
      numero_de_orden: '13-14482-02970',
      fase_desde: '2026-11-04T10:00:00+00:00',
      fase: { id: FASE, nombre: 'En tránsito', color: '#0ea5e9', es_final: false },
      valores: {
        ...sinValores,
        taller: { id: TALLER, nombre: 'Jesús', activo: true },
        bodega: { id: BODEGA, nombre: 'Miami', activo: true },
      },
      transporte: {
        id: TRANSPORTE,
        actualizado_en: VERSION,
        sigue_al_vehiculo: false,
        contenedor: {
          id: CONTENEDOR,
          numero: 'MRSU7841253',
          actualizado_en: VERSION,
          de_otro_origen: false,
        },
        embarque: { id: EMBARQUE, actualizado_en: VERSION },
        zarpe_el: '2026-11-10',
        eta_el: '2026-12-20',
        arribo_el: null,
        notas: 'Va con el lote de noviembre',
      },
    }),
  ],
  {
    ap_vence_el: '2027-01-15',
    llegada_del_vehiculo: { fecha: '2026-12-20', estimada: true },
  },
)

describe('itemsResueltosDesde', () => {
  it('un ítem con todo: los datos de la hoja «Pedidos», sus valores, su fase y su transporte', () => {
    const r = itemsResueltosDesde(conTodo)
    expect(r).not.toBeNull()
    expect(r?.hayMas).toBe(false)
    expect(r?.proyectoActualizadoEn).toBe(VERSION)
    expect(r?.apVenceEl).toBe('2027-01-15')
    expect(r?.llegadaDelVehiculo).toEqual({ fecha: '2026-12-20', estimada: true })
    const [fila] = r?.filas ?? []
    expect(fila).toMatchObject({
      pedidoEl: '2026-11-03',
      tallerId: TALLER,
      bodegaId: BODEGA,
      numeroDeOrden: '13-14482-02970',
      faseDesde: '2026-11-04T10:00:00+00:00',
      fase: { nombre: 'En tránsito', esFinal: false },
      actualizadoEn: VERSION,
    })
    expect(fila?.valores.taller).toEqual({ id: TALLER, nombre: 'Jesús', activo: true })
    expect(fila?.transporte).toEqual({
      id: TRANSPORTE,
      actualizadoEn: VERSION,
      sigueAlVehiculo: false,
      contenedor: {
        id: CONTENEDOR,
        numero: 'MRSU7841253',
        actualizadoEn: VERSION,
        deOtroOrigen: false,
      },
      embarque: { id: EMBARQUE, actualizadoEn: VERSION },
      zarpeEl: '2026-11-10',
      etaEl: '2026-12-20',
      arriboEl: null,
      notas: 'Va con el lote de noviembre',
    })
  })
})

describe('itemsResueltosDesde con transporte y tope', () => {
  it('uno que viaja con el vehículo sin datos del vehículo: sin contenedor, embarque ni fechas', () => {
    const r = itemsResueltosDesde(
      lectura([
        item({
          transporte: {
            id: TRANSPORTE,
            actualizado_en: VERSION,
            sigue_al_vehiculo: true,
            contenedor: null,
            embarque: null,
            zarpe_el: null,
            eta_el: null,
            arribo_el: null,
            notas: null,
          },
        }),
      ]),
    )
    expect(r?.filas[0]?.transporte).toMatchObject({
      sigueAlVehiculo: true,
      contenedor: null,
      embarque: null,
      etaEl: null,
    })
    expect(r?.llegadaDelVehiculo).toBeNull()
  })

  it('un contenedor de otro origen llega rotulado', () => {
    const r = itemsResueltosDesde(
      lectura([
        item({
          transporte: {
            id: TRANSPORTE,
            actualizado_en: VERSION,
            sigue_al_vehiculo: false,
            contenedor: {
              id: CONTENEDOR,
              numero: 'MSCU1234565',
              actualizado_en: VERSION,
              de_otro_origen: true,
            },
            embarque: null,
            zarpe_el: null,
            eta_el: null,
            arribo_el: null,
            notas: null,
          },
        }),
      ]),
    )
    expect(r?.filas[0]?.transporte?.contenedor?.deOtroOrigen).toBe(true)
  })

  it('con 201 ítems muestra 200 y dice que hay más', () => {
    const items = Array.from({ length: 201 }, () => item())
    const r = itemsResueltosDesde(lectura(items))
    expect(r?.filas).toHaveLength(200)
    expect(r?.hayMas).toBe(true)
  })

  it('lo que no tiene la forma esperada es nulo', () => {
    expect(itemsResueltosDesde(lectura([item({ valores: { taller: null } })]))).toBeNull()
    expect(itemsResueltosDesde(lectura([item({ pedido_el: '03/11/2026' })]))).toBeNull()
    expect(itemsResueltosDesde({ items: [] })).toBeNull()
  })
})

describe('nombreDelValorResuelto', () => {
  it('un valor inactivo conserva su nombre y lo dice; sin valor, nulo', () => {
    expect(nombreDelValorResuelto({ id: TALLER, nombre: 'Jesús', activo: true })).toBe('Jesús')
    expect(nombreDelValorResuelto({ id: TALLER, nombre: 'Jesús', activo: false })).toBe(
      'Jesús (inactivo)',
    )
    expect(nombreDelValorResuelto(null)).toBeNull()
  })
})

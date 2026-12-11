import { describe, expect, it } from 'vitest'
import {
  CANALES_DE_AFORO,
  conDatosDeVehiculos,
  declaracionDesde,
  esCanalDeAforo,
  filasDeDeclaracionDesde,
  textoDelCanal,
} from './declaracion'

const ID = '44444444-4444-4444-8444-444444444444'
const VEHICULO = '55555555-5555-4555-8555-555555555555'
const ORIGEN = '66666666-6666-4666-8666-666666666666'
const CONTENEDOR = '77777777-7777-4777-8777-777777777777'
const EMBARQUE = '88888888-8888-4888-8888-888888888888'

const fila = {
  id: ID,
  numero: 'DUI-1',
  canal: 'verde',
  aceptada_el: '2026-11-01',
  vence_tributos_el: null,
  despachante: null,
  deposito: null,
  creado_en: '2026-11-10T10:00:00Z',
  actualizado_en: '2026-11-10T10:00:00Z',
  vehiculos: 2,
  primeros: [{ vehiculo_id: VEHICULO, titulo: 'Toyota Hilux' }],
  hay_ocultos: false,
  pagada: false,
  faltan: 2,
}

describe('el canal de aforo', () => {
  it('sus valores y su texto salen de un solo lugar', () => {
    expect(CANALES_DE_AFORO.map(textoDelCanal)).toEqual(['Verde', 'Amarillo', 'Rojo'])
    expect(textoDelCanal(null)).toBe('Sin canal')
    expect(esCanalDeAforo('azul')).toBe(false)
  })
})

describe('lo que devuelve la base', () => {
  it('las filas de la lista se nombran en camelCase', () => {
    expect(filasDeDeclaracionDesde([fila])).toEqual([
      {
        id: ID,
        numero: 'DUI-1',
        canal: 'verde',
        aceptadaEl: '2026-11-01',
        venceTributosEl: null,
        despachante: null,
        deposito: null,
        creadoEn: '2026-11-10T10:00:00Z',
        actualizadoEn: '2026-11-10T10:00:00Z',
        vehiculos: 2,
        primeros: [{ vehiculoId: VEHICULO, titulo: 'Toyota Hilux' }],
        hayOcultos: false,
        pagada: false,
        faltan: 2,
      },
    ])
  })

  it('una fila con otra forma vuelve nulo y no se descarta en silencio', () => {
    expect(filasDeDeclaracionDesde([{ ...fila, id: 'x' }])).toBeNull()
    expect(filasDeDeclaracionDesde({})).toBeNull()
  })

  it('un canal que no se conoce queda sin canal', () => {
    expect(filasDeDeclaracionDesde([{ ...fila, canal: 'azul' }])?.[0]?.canal).toBeNull()
  })

  it('la declaración leída trae su versión, sus vehículos y si hay más', () => {
    const leida = declaracionDesde({
      ...fila,
      notas: 'n',
      hay_mas: true,
      vehiculos: [
        {
          vehiculo_id: VEHICULO,
          titulo: 'Toyota Hilux',
          origen_id: ORIGEN,
          fase_id: null,
          fase: null,
          agregado_en: '2026-11-10T10:00:00Z',
          tributo: true,
          contenedor: { id: CONTENEDOR, numero: 'MSCU1234567' },
          embarque: { id: EMBARQUE, booking: 'BK-1' },
        },
      ],
    })
    expect(leida?.actualizadoEn).toBe('2026-11-10T10:00:00Z')
    expect(leida?.hayMas).toBe(true)
    expect(leida?.vehiculos).toEqual([
      {
        vehiculoId: VEHICULO,
        titulo: 'Toyota Hilux',
        vin: null,
        lote: null,
        portadaRuta: null,
        origenId: ORIGEN,
        faseId: null,
        fase: null,
        agregadoEn: '2026-11-10T10:00:00Z',
        tributo: true,
        contenedor: { id: CONTENEDOR, numero: 'MSCU1234567' },
        embarque: { id: EMBARQUE, booking: 'BK-1' },
      },
    ])
    expect(declaracionDesde({ ...fila, vehiculos: 2 })).toBeNull()
  })
})

it('suma el VIN, el lote y la portada a cada vehículo; el que no vino queda sin ellos', () => {
  const base = declaracionDesde({ ...fila, notas: null, hay_mas: false, vehiculos: [] })
  const vehiculo = {
    vehiculoId: VEHICULO,
    titulo: 'Toyota Hilux',
    vin: null,
    lote: null,
    portadaRuta: null,
    origenId: ORIGEN,
    faseId: null,
    fase: null,
    agregadoEn: '2026-11-10T10:00:00Z',
    tributo: false,
    contenedor: null,
    embarque: null,
  }
  if (base === null) throw new Error('La declaración de ejemplo no se leyó.')
  const declaracion = {
    ...base,
    vehiculos: [vehiculo, { ...vehiculo, vehiculoId: ORIGEN }],
  }
  const leida = conDatosDeVehiculos(declaracion, [
    {
      vehiculo_id: VEHICULO,
      vehiculos: { vin: 'V1', lote: null, vehiculos_imagenes: [{ ruta_miniatura: 'a.webp' }] },
    },
  ])
  expect(leida?.vehiculos.map((v) => [v.vin, v.portadaRuta])).toEqual([
    ['V1', 'a.webp'],
    [null, null],
  ])
  expect(conDatosDeVehiculos(declaracion, {})).toBeNull()
})

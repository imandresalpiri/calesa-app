import { describe, expect, it } from 'vitest'
import {
  motivoDeFila,
  motivoParaNoAgregar,
  motivoParaNoCambiarVehiculos,
  paginaParaDeclararDesde,
  textoDeAgregar,
  textoDeElegidos,
  vinYLote,
} from './para-elegir'

const ESTA = '00000000-0000-4000-8000-000000000001'
const OTRA = '00000000-0000-4000-8000-000000000002'
const VEHICULO = '00000000-0000-4000-8000-000000000003'
const libre = { id: VEHICULO, fase: 'Aduana', permiteAduana: true, declaracion: null }

describe('lo que devuelve la base', () => {
  const crudo = {
    vehiculos: [
      {
        id: VEHICULO,
        titulo: 'Hilux',
        vin: null,
        lote: '77',
        fase: 'Aduana',
        permite_aduana: true,
        portada: null,
        desde: '2026-12-11T10:00:00+00:00',
        declaracion_id: OTRA,
        declaracion: '123',
      },
    ],
    hay_mas: true,
  }

  it('se nombra y trae su declaración', () => {
    const pagina = paginaParaDeclararDesde(crudo)
    expect(pagina?.hayMas).toBe(true)
    expect(pagina?.filas[0]?.declaracion).toEqual({ id: OTRA, numero: '123' })
    expect(pagina?.filas[0]?.permiteAduana).toBe(true)
  })

  it('con otra forma es nulo', () => {
    expect(paginaParaDeclararDesde({ vehiculos: [{}], hay_mas: false })).toBeNull()
  })
})

describe('por qué una fila no se elige', () => {
  it('la libre en una fase de aduana se elige', () => {
    expect(motivoDeFila(libre, ESTA, new Set())).toBeNull()
  })

  it('la de esta declaración dice que ya está', () => {
    expect(motivoDeFila(libre, ESTA, new Set([VEHICULO]))).toBe('Ya está')
    expect(
      motivoDeFila({ ...libre, declaracion: { id: ESTA, numero: '1' } }, ESTA, new Set()),
    ).toBe('Ya está')
  })

  it('la de otra la nombra', () => {
    expect(
      motivoDeFila({ ...libre, declaracion: { id: OTRA, numero: '9' } }, ESTA, new Set()),
    ).toBe('En la declaración N.º 9')
  })

  it('sin fase o en una que no permite aduana lo dice', () => {
    expect(motivoDeFila({ ...libre, fase: null }, ESTA, new Set())).toBe('No está en ninguna fase')
    expect(motivoDeFila({ ...libre, permiteAduana: false }, ESTA, new Set())).toBe(
      'Su fase no permite aduana',
    )
  })
})

describe('el pie del paso', () => {
  it('sin elegidos no agrega', () => {
    expect(motivoParaNoAgregar(0, 0)).toBe('Elige al menos un vehículo.')
  })

  it('no deja pasar de 200', () => {
    expect(motivoParaNoAgregar(2, 198)).toBeNull()
    expect(motivoParaNoAgregar(3, 198)).toBe(
      'Una declaración lleva hasta 200 vehículos: caben 2 más.',
    )
    expect(motivoParaNoAgregar(1, 201)).toBe(
      'Una declaración lleva hasta 200 vehículos: caben 0 más.',
    )
  })

  it('cuenta lo elegido', () => {
    expect(textoDeAgregar(0)).toBe('Agregar vehículos')
    expect(textoDeAgregar(1)).toBe('Agregar 1 vehículo')
    expect(textoDeAgregar(3)).toBe('Agregar 3 vehículos')
    expect(textoDeElegidos(1)).toBe('1 elegido')
    expect(textoDeElegidos(0)).toBe('0 elegidos')
  })
})

it('el VIN y el lote, los que haya', () => {
  expect(vinYLote({ vin: 'A1', lote: '7' })).toBe('VIN A1 · Lote 7')
  expect(vinYLote({ vin: null, lote: '7' })).toBe('Lote 7')
  expect(vinYLote({ vin: null, lote: null })).toBe('')
})

it('sólo con permiso, origen y sin canal se agregan y quitan vehículos', () => {
  const puede = { conCanal: false, puedeGestionar: true, sinOrigen: false }
  expect(motivoParaNoCambiarVehiculos(puede)).toBeNull()
  expect(motivoParaNoCambiarVehiculos({ ...puede, conCanal: true })).toBe(
    'Con canal asignado, los vehículos ya no cambian.',
  )
  expect(motivoParaNoCambiarVehiculos({ ...puede, puedeGestionar: false })).toBe(
    'No tienes permiso para agregar ni quitar vehículos.',
  )
  expect(
    motivoParaNoCambiarVehiculos({ ...puede, puedeGestionar: false, sinOrigen: true }),
  ).toContain('sólo se consulta')
})

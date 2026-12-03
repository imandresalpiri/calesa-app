import { describe, expect, it } from 'vitest'
import {
  alineacionDeLaTarjeta,
  alineacionDelCampo,
  camposEnSuOrden,
  errorDelLado,
  gruposDeLasTarjetas,
  lugarDibujado,
  repartoDe,
  tarjetasEnSuOrden,
  vaPropio,
} from './alineacion'
import { lugarDeLaTarjeta, type CampoDelAcomodo, type TarjetaDelAcomodo } from './forma'

const campo = (clave: string, alineacion?: string): CampoDelAcomodo => ({
  clave,
  ancho: 'entera',
  ...(alineacion === undefined ? {} : { alineacion }),
})

const tarjeta = (cambios: Partial<TarjetaDelAcomodo> = {}): TarjetaDelAcomodo => ({
  id: 't',
  titulo: null,
  nota: null,
  columna: 1,
  fila: 1,
  ancho: 6,
  alto: 1,
  campos: [],
  ...cambios,
})

const colocada = (t: TarjetaDelAcomodo) => ({
  lugar: lugarDeLaTarjeta(t),
  alineacion: alineacionDeLaTarjeta(t),
})

describe('de qué lado va cada pieza', () => {
  it('sin dato sigue a su contenedor; el suyo gana; uno que no se conoce es como si no estuviera', () => {
    expect(alineacionDeLaTarjeta(tarjeta())).toBe('arriba')
    expect(alineacionDeLaTarjeta(tarjeta({ alineacion: 'abajo' }))).toBe('abajo')
    expect(alineacionDeLaTarjeta(tarjeta({ alineacion: 'medio' }))).toBe('arriba')
    const deAbajo = tarjeta({ alineacion_campos: 'abajo' })
    expect(alineacionDelCampo(campo('a'), tarjeta())).toBe('arriba')
    expect(alineacionDelCampo(campo('a'), deAbajo)).toBe('abajo')
    expect(alineacionDelCampo(campo('a', 'arriba'), deAbajo)).toBe('arriba')
    expect(alineacionDelCampo(campo('a', 'medio'), deAbajo)).toBe('abajo')
    // El «Va» de la tarjeta es el suyo: no es el de sus campos.
    expect(alineacionDelCampo(campo('a'), tarjeta({ alineacion: 'abajo' }))).toBe('arriba')
  })

  it('el editor marca la que no sigue a su contenedor y dice qué falta con un valor que no se conoce', () => {
    const acomodo = {
      version: 1 as const,
      tarjetas: [tarjeta({ alineacion: 'abajo', campos: [campo('a', 'arriba'), campo('b', 'x')] })],
    }
    expect(vaPropio(acomodo, { tipo: 'tarjeta', id: 't' })).toBe('abajo')
    expect(vaPropio(acomodo, { tipo: 'campo', clave: 'a' })).toBe('arriba')
    expect(vaPropio(acomodo, { tipo: 'campo', clave: 'b' })).toBeNull()
    expect([undefined, 'abajo', 'x'].map(errorDelLado)).toEqual([
      undefined,
      undefined,
      'Elige arriba o abajo.',
    ])
  })

  it('el orden de lectura: lo de arriba y después lo de abajo, cada grupo en su orden', () => {
    const t = tarjeta({
      campos: [campo('a', 'abajo'), campo('b'), campo('c', 'abajo'), campo('d')],
    })
    expect(camposEnSuOrden(t).map((c) => c.clave)).toEqual(['b', 'd', 'a', 'c'])
    const tarjetas = [
      tarjeta({ id: 'uno', alineacion: 'abajo' }),
      tarjeta({ id: 'tres', fila: 2 }),
      tarjeta({ id: 'dos', columna: 7 }),
    ]
    expect(tarjetasEnSuOrden(tarjetas).map((x) => x.id)).toEqual(['dos', 'tres', 'uno'])
  })
})

describe('dónde se dibuja una tarjeta', () => {
  it('todas del mismo lado: en su fila del diseño, sin grupos', () => {
    const t = tarjeta({ fila: 3, alineacion: 'abajo' })
    expect(gruposDeLasTarjetas([colocada(t)])).toBeNull()
    expect(lugarDibujado(colocada(t), null)).toEqual(lugarDeLaTarjeta(t))
  })

  it('con tarjetas de los dos lados, las de abajo van debajo de las de arriba', () => {
    const arriba = colocada(tarjeta())
    const abajo = colocada(tarjeta({ columna: 7, alineacion: 'abajo' }))
    const grupos = gruposDeLasTarjetas([arriba, abajo])
    expect(lugarDibujado(arriba, grupos).posicion).toEqual({ columna: 1, fila: 1 })
    // La fila 2 es la del medio, que se queda con lo que sobra.
    expect(lugarDibujado(abajo, grupos).posicion).toEqual({ columna: 7, fila: 3 })
  })
})

it('el reparto de los controles de una tarjeta; sin ninguno, arriba', () => {
  const arriba = { alineacion: 'arriba' } as const
  const abajo = { alineacion: 'abajo' } as const
  expect(repartoDe([])).toBe('arriba')
  expect(repartoDe([arriba])).toBe('arriba')
  expect(repartoDe([abajo, abajo])).toBe('abajo')
  expect(repartoDe([arriba, abajo])).toBe('dos_grupos')
})

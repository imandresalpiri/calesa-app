import { describe, expect, it } from 'vitest'
import type { FlujoConfigurable } from './flujo'
import {
  armarSelector,
  candidatosParaCopiar,
  entradaFija,
  flujosParaCopiar,
  nombreEnFrase,
  queFlujoEs,
  textoSinFlujo,
  type OrigenDelSelector,
} from './selector-de-flujos'

const guid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const SUBASTA: OrigenDelSelector = {
  id: guid(1),
  nombre: 'Subasta',
  color: '#111111',
  activo: true,
}
const OFICINA: OrigenDelSelector = {
  id: guid(2),
  nombre: 'Oficina',
  color: '#222222',
  activo: false,
}
const AJENO: OrigenDelSelector = { id: guid(3), nombre: 'Ajeno', color: '#333333', activo: true }

const flujoDe = (
  n: number,
  origen: OrigenDelSelector | null,
  extra: Partial<FlujoConfigurable> = {},
): FlujoConfigurable => ({
  id: guid(100 + n),
  ambito: origen ? 'vehiculos' : 'repuestos',
  origenId: origen?.id ?? null,
  nombre: origen ? `Flujo ${String(n)}` : 'Repuestos sin vehículo',
  activo: true,
  ...extra,
})

const repuestosDe = (n: number, origen: OrigenDelSelector) =>
  flujoDe(n, origen, { ambito: 'repuestos' })

describe('armarSelector', () => {
  it('pone los dos flujos de cada origen en el orden recibido y el de los proyectos sin vehículo al final', () => {
    const entradas = armarSelector(
      [flujoDe(0, null), repuestosDe(11, SUBASTA), flujoDe(2, OFICINA), flujoDe(1, SUBASTA)],
      [SUBASTA, OFICINA],
    )
    expect(entradas.map((e) => [e.titulo, e.flujo.id])).toEqual([
      ['Subasta', guid(101)],
      ['Subasta', guid(111)],
      ['Oficina (inactivo)', guid(102)],
      ['Repuestos sin vehículo', guid(100)],
    ])
    expect(entradas.map((e) => e.color)).toEqual(['#111111', '#111111', '#222222', null])
  })

  it('no ofrece un flujo cuyo origen no llegó en la lista', () => {
    const entradas = armarSelector([flujoDe(1, SUBASTA), flujoDe(3, AJENO)], [SUBASTA])
    expect(entradas.map((e) => e.flujo.origenId)).toEqual([SUBASTA.id])
  })

  it('un origen sin flujo configurable no aparece', () => {
    expect(armarSelector([flujoDe(1, SUBASTA)], [SUBASTA, OFICINA])).toHaveLength(1)
  })

  it('el de los proyectos sin vehículo lleva el nombre del flujo, no un texto fijo', () => {
    const [entrada] = armarSelector([flujoDe(0, null, { nombre: 'Flujo del taller' })], [])
    expect(entrada?.titulo).toBe('Flujo del taller')
  })
})

describe('entradaFija', () => {
  const entradas = armarSelector(
    [flujoDe(1, SUBASTA), repuestosDe(11, SUBASTA), flujoDe(2, OFICINA), flujoDe(0, null)],
    [SUBASTA, OFICINA],
  )

  it('con el origen abre su logística y con el ámbito además, sus repuestos', () => {
    expect(entradaFija(entradas, { origenId: SUBASTA.id })?.flujo.id).toBe(guid(101))
    expect(entradaFija(entradas, { ambito: 'repuestos', origenId: SUBASTA.id })?.flujo.id).toBe(
      guid(111),
    )
  })

  it('sólo con el ámbito abre el de los proyectos sin vehículo, nunca el de un origen', () => {
    expect(entradaFija(entradas, { ambito: 'repuestos' })?.flujo.id).toBe(guid(100))
    const deOrigenes = entradas.filter((e) => e.flujo.origenId !== null)
    expect(entradaFija(deOrigenes, { ambito: 'repuestos' })).toBeNull()
  })

  it('un origen sin flujo configurable da null: nunca cae en el de otro', () => {
    expect(entradaFija(entradas, { origenId: AJENO.id })).toBeNull()
    expect(entradaFija(entradas, { ambito: 'repuestos', origenId: OFICINA.id })).toBeNull()
    expect(entradaFija([], { origenId: SUBASTA.id })).toBeNull()
  })

  it('dice el ámbito y el origen de un flujo fijo', () => {
    expect(queFlujoEs({ origenId: SUBASTA.id })).toEqual({
      ambito: 'vehiculos',
      origenId: SUBASTA.id,
    })
    expect(queFlujoEs({ ambito: 'repuestos', origenId: SUBASTA.id })).toEqual({
      ambito: 'repuestos',
      origenId: SUBASTA.id,
    })
    expect(queFlujoEs({ ambito: 'repuestos' })).toEqual({ ambito: 'repuestos', origenId: null })
  })

  it('el texto sin flujo y el nombre dentro de una frase distinguen los tres', () => {
    expect(textoSinFlujo({ origenId: SUBASTA.id })).toBe('Este origen todavía no tiene flujo.')
    expect(textoSinFlujo({ ambito: 'repuestos', origenId: SUBASTA.id })).toBe(
      'Este origen todavía no tiene flujo de repuestos.',
    )
    expect(textoSinFlujo({ ambito: 'repuestos' })).toBe(
      'Todavía no hay flujo para los proyectos sin vehículo.',
    )
    expect(entradas.map(nombreEnFrase)).toEqual([
      'Subasta',
      'repuestos de Subasta',
      'Oficina (inactivo)',
      'los proyectos sin vehículo',
    ])
  })
})

describe('flujosParaCopiar', () => {
  // Las entradas ya vienen filtradas por permisos: un origen que quien mira no configura no llega (AJENO no está en la lista de orígenes).
  const entradas = armarSelector(
    [
      flujoDe(1, SUBASTA),
      repuestosDe(11, SUBASTA),
      flujoDe(2, OFICINA),
      repuestosDe(12, OFICINA),
      flujoDe(3, AJENO),
      flujoDe(0, null),
    ],
    [SUBASTA, OFICINA],
  )
  const conFases = new Set([101, 111, 102, 112, 103, 100].map(guid))
  const logistica = (n: number) => ({ id: guid(n), ambito: 'vehiculos' }) as const
  const repuestos = (n: number) => ({ id: guid(n), ambito: 'repuestos' }) as const

  it('a una logística le ofrece las otras logísticas con fases, menos la propia, en el orden de las entradas', () => {
    expect(flujosParaCopiar(entradas, logistica(102), conFases)).toEqual([
      { flujoId: guid(101), origenId: SUBASTA.id, titulo: 'Subasta', color: '#111111' },
    ])
  })

  it('deja fuera los que no tienen fases activas', () => {
    expect(
      flujosParaCopiar(entradas, logistica(999), new Set([guid(102)])).map((f) => f.flujoId),
    ).toEqual([guid(102)])
  })

  it('a unos repuestos le ofrece los de otros orígenes y el de los proyectos sin vehículo, nunca una logística', () => {
    expect(
      flujosParaCopiar(entradas, repuestos(111), conFases).map((f) => [f.flujoId, f.origenId]),
    ).toEqual([
      [guid(112), OFICINA.id],
      [guid(100), null],
    ])
    expect(candidatosParaCopiar(entradas, repuestos(100))).toEqual([guid(111), guid(112)])
  })

  it('nunca ofrece a una logística unos repuestos ni un origen que quien mira no configura', () => {
    expect(flujosParaCopiar(entradas, logistica(999), conFases).map((f) => f.flujoId)).toEqual([
      guid(101),
      guid(102),
    ])
  })

  it('pregunta las fases sólo de los de su ámbito, menos el propio', () => {
    expect(candidatosParaCopiar(entradas, logistica(101))).toEqual([guid(102)])
  })

  it('un flujo que quien mira sólo ve en lectura no se pregunta ni se ofrece', () => {
    const visibles = armarSelector(
      [
        { ...flujoDe(1, SUBASTA), soloLectura: false },
        { ...flujoDe(2, OFICINA), soloLectura: true },
      ],
      [SUBASTA, OFICINA],
    )
    expect(candidatosParaCopiar(visibles, logistica(999))).toEqual([guid(101)])
    expect(flujosParaCopiar(visibles, logistica(999), conFases).map((f) => f.flujoId)).toEqual([
      guid(101),
    ])
  })
})

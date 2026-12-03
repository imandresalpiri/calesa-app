import { describe, expect, it } from 'vitest'
import type { NodoDeLaCadena } from './cadena'
import {
  claveDelDialogo,
  contenidoDelModal,
  dialogoPedido,
  hayOtraCapa,
} from './dialogo-de-que-falta'

const NADA = { panel: null, hueco: null, seccion: null, pedir: null }

describe('el modal de «Qué falta» en la URL', () => {
  it('un ítem no usa `?panel=`, que cerraría su panel', () => {
    expect(claveDelDialogo('vehiculo')).toBe('panel')
    expect(claveDelDialogo('repuesto')).toBe('dialogo')
  })

  it('abre sólo con un modal conocido y su destino', () => {
    expect(dialogoPedido('que-falta', 'f1')).toEqual({ tipo: 'que-falta', destino: 'f1' })
    expect(dialogoPedido('mover', 'f1')).toEqual({ tipo: 'mover', destino: 'f1' })
    expect(dialogoPedido('mover', null)).toBeNull()
    expect(dialogoPedido('lote', 'f1')).toBeNull()
  })

  it('se aparta si hay un drawer, «Pedirlo» u otro panel encima', () => {
    expect(hayOtraCapa(NADA)).toBe(false)
    expect(hayOtraCapa({ ...NADA, panel: 'que-falta' })).toBe(false)
    expect(hayOtraCapa({ ...NADA, hueco: 'que-falta' })).toBe(false)
    expect(hayOtraCapa({ ...NADA, hueco: 'documentos' })).toBe(true)
    expect(hayOtraCapa({ ...NADA, seccion: 'dinero' })).toBe(true)
    expect(hayOtraCapa({ ...NADA, pedir: 'requisito' })).toBe(true)
    expect(hayOtraCapa({ ...NADA, panel: 'pago' })).toBe(true)
  })
})

const nodo = { clave: 'f2', faseId: 'f2', nombre: 'Aduana' } as NodoDeLaCadena

describe('lo que el modal muestra', () => {
  it('el pedido de la URL manda sobre la fase que se mira', () => {
    const pedido = { tipo: 'mover', destino: 'f1' } as const
    expect(contenidoDelModal(pedido, { tipo: 'pasada', nodo }, true)).toEqual({
      tipo: 'destino',
      vista: 'mover',
      destino: 'f1',
    })
    expect(contenidoDelModal(null, { tipo: 'actual' }, true)).toBeNull()
  })

  it('una fase directa es su destino; una indirecta no se puede mover; una pasada no espera la lectura', () => {
    expect(contenidoDelModal(null, { tipo: 'directa', nodo }, true)).toEqual({
      tipo: 'destino',
      vista: 'que-falta',
      destino: 'f2',
    })
    expect(contenidoDelModal(null, { tipo: 'indirecta', nodo, primero: 'Puerto' }, true)).toEqual({
      tipo: 'indirecta',
      nodo,
      primero: 'Puerto',
    })
    expect(contenidoDelModal(null, { tipo: 'indirecta', nodo, primero: null }, false)).toEqual({
      tipo: 'sin_saber',
      nombre: 'Aduana',
    })
    expect(contenidoDelModal(null, { tipo: 'pasada', nodo }, false)?.tipo).toBe('pasada')
  })
})

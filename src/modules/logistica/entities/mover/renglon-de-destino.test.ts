import { describe, expect, it } from 'vitest'
import {
  botonDeVerQueFalta,
  explicacionDelDestino,
  nombreDeVerQueFalta,
  renglonDeDestino,
  textoDeLosOpcionales,
  textoDeMoverA,
  textoDePasar,
} from './renglon-de-destino'

const LIMPIA = { faltan: [], impedido: false }

describe('renglonDeDestino', () => {
  it('sólo quien puede mover, con todo cumplido, tiene el botón de pasar', () => {
    expect(renglonDeDestino({ vista: LIMPIA, puedeMover: true })).toEqual({
      tipo: 'listo',
      texto: 'Listo',
      boton: 'mover',
    })
    expect(renglonDeDestino({ vista: LIMPIA, puedeMover: false })).toEqual({
      tipo: 'sin_permiso',
      texto: 'No falta nada',
      boton: 'ver',
    })
  })

  it('cuenta los obligatorios que faltan y nombra hasta dos, con o sin permiso', () => {
    const una = { faltan: ['BL'], impedido: true }
    expect(renglonDeDestino({ vista: una, puedeMover: true }).texto).toBe('Falta 1: BL')
    const dos = { faltan: ['BL', 'Factura'], impedido: true }
    expect(renglonDeDestino({ vista: dos, puedeMover: true }).texto).toBe('Faltan 2: BL, Factura')
    const cuatro = { faltan: ['BL', 'Factura', 'VIN', 'Naviera'], impedido: true }
    expect(renglonDeDestino({ vista: cuatro, puedeMover: false })).toEqual({
      tipo: 'faltan',
      texto: 'Faltan 4: BL, Factura +2',
      boton: 'ver',
      cuantos: 4,
    })
  })

  it('si otra cosa cierra el paso (la salida, el rol) no ofrece pasar', () => {
    expect(renglonDeDestino({ vista: { faltan: [], impedido: true }, puedeMover: true })).toEqual({
      tipo: 'impedido',
      texto: 'No se puede mover',
      boton: 'ver',
    })
  })

  it('sin vista previa ofrece reintentar', () => {
    expect(renglonDeDestino({ vista: null, puedeMover: true }).boton).toBe('reintentar')
  })
})

describe('textos', () => {
  it('el botón dice el paso, y a la fase final «Marcar como»', () => {
    expect(textoDePasar('En aduana', false)).toBe('Pasar a En aduana')
    expect(textoDePasar('Entregado', true)).toBe('Marcar como Entregado')
  })

  it('explica el destino con su descripción o con el paso', () => {
    expect(explicacionDelDestino('En aduana', 'Se pagan los tributos.')).toBe(
      'Se pagan los tributos.',
    )
    expect(explicacionDelDestino('En aduana', null)).toBe('Pasa a «En aduana».')
  })

  it('«Ver qué falta» dice cuánto y, para un lector, de qué destino', () => {
    expect(botonDeVerQueFalta(2)).toBe('Ver qué falta (2)')
    expect(botonDeVerQueFalta(0)).toBe('Ver qué falta')
    expect(nombreDeVerQueFalta('Aduana', 2)).toBe('Ver qué falta (2) para «Aduana»')
  })

  it('el modal nombra el destino y distingue la fase inicial', () => {
    expect(textoDeMoverA('Aduana')).toBe('Mover a «Aduana»')
    expect(textoDeMoverA('Aduana', true)).toBe('Mover a la fase inicial «Aduana»')
  })

  it('cuenta los opcionales sin cumplir', () => {
    expect(textoDeLosOpcionales(1)).toBe('Queda 1 opcional sin cumplir.')
    expect(textoDeLosOpcionales(2)).toBe('Quedan 2 opcionales sin cumplir.')
  })
})

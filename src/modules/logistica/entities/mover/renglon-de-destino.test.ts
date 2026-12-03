import { describe, expect, it } from 'vitest'
import { renglonDeDestino, textoDeLosOpcionales, textoDeMoverA } from './renglon-de-destino'

const LIMPIA = { faltan: 0, impedido: false }

describe('renglonDeDestino', () => {
  it('sólo quien puede mover, con todo cumplido, ve «Mover»', () => {
    expect(renglonDeDestino({ vista: LIMPIA, puedeMover: true })).toEqual({
      tipo: 'listo',
      texto: 'Listo para mover',
      boton: 'mover',
    })
    expect(renglonDeDestino({ vista: LIMPIA, puedeMover: false })).toEqual({
      tipo: 'sin_permiso',
      texto: 'No falta nada',
      boton: 'ver',
    })
  })

  it('cuenta los obligatorios que faltan, con o sin permiso', () => {
    const una = { faltan: 1, impedido: true }
    expect(renglonDeDestino({ vista: una, puedeMover: true }).texto).toBe('Falta 1')
    expect(renglonDeDestino({ vista: { ...una, faltan: 3 }, puedeMover: false })).toEqual({
      tipo: 'faltan',
      texto: 'Faltan 3',
      boton: 'ver',
    })
  })

  it('si otra cosa cierra el paso (la salida, el rol) no ofrece «Mover»', () => {
    expect(renglonDeDestino({ vista: { faltan: 0, impedido: true }, puedeMover: true })).toEqual({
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
  it('nombra el destino y distingue la fase inicial', () => {
    expect(textoDeMoverA('Aduana')).toBe('Mover a «Aduana»')
    expect(textoDeMoverA('Aduana', true)).toBe('Mover a la fase inicial «Aduana»')
  })

  it('cuenta los opcionales sin cumplir', () => {
    expect(textoDeLosOpcionales(1)).toBe('Queda 1 opcional sin cumplir.')
    expect(textoDeLosOpcionales(2)).toBe('Quedan 2 opcionales sin cumplir.')
  })
})

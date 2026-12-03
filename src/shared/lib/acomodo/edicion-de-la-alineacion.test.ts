import { describe, expect, it } from 'vitest'
import {
  cambiarAlineacionDeCampo,
  cambiarAlineacionDeLosCampos,
  cambiarAlineacionDeTarjeta,
} from './edicion-de-la-alineacion'
import type { Edicion } from './edicion'
import { esquemaDelAcomodo, type AcomodoDelAlta } from './forma'

const A: AcomodoDelAlta = {
  version: 1,
  tarjetas: [
    {
      id: 'contacto',
      titulo: null,
      nota: null,
      columna: 1,
      fila: 1,
      ancho: 6,
      alto: 1,
      campos: [
        { clave: 'nombre', ancho: 'mitad' },
        { clave: 'correo', ancho: 'mitad' },
      ],
    },
  ],
}
const NOMBRES = { tarjeta: () => '«Contacto»', campo: () => '«Correo»' }
const NADA = { acomodo: null, anuncio: null }

const tras = (r: Edicion) => {
  if (r.acomodo === null) throw new Error('No cambió nada')
  return r.acomodo
}

describe('elegir de qué lado va una pieza', () => {
  it('lo escribe, lo anuncia y «Como…» lo quita', () => {
    const campo = cambiarAlineacionDeCampo(A, 'correo', 'abajo', NOMBRES)
    expect(tras(campo).tarjetas[0]?.campos[1]).toEqual({
      clave: 'correo',
      ancho: 'mitad',
      alineacion: 'abajo',
    })
    expect(campo.anuncio).toBe('«Correo» va abajo en «Contacto».')
    const comoLaTarjeta = cambiarAlineacionDeCampo(tras(campo), 'correo', null, NOMBRES)
    expect(comoLaTarjeta).toEqual({ acomodo: A, anuncio: '«Correo» va como «Contacto».' })

    const tarjeta = cambiarAlineacionDeTarjeta(A, 'contacto', 'arriba', NOMBRES)
    expect(tras(tarjeta).tarjetas[0]?.alineacion).toBe('arriba')
    expect(tarjeta.anuncio).toBe('«Contacto» va arriba en el formulario.')
    expect(cambiarAlineacionDeTarjeta(tras(tarjeta), 'contacto', null, NOMBRES)).toEqual({
      acomodo: A,
      anuncio: '«Contacto» va como el formulario.',
    })

    const campos = cambiarAlineacionDeLosCampos(A, 'contacto', 'abajo', NOMBRES)
    expect(tras(campos).tarjetas[0]?.alineacion_campos).toBe('abajo')
    expect(campos.anuncio).toBe('Los campos de «Contacto» van abajo, por defecto.')
    expect(
      cambiarAlineacionDeLosCampos(tras(campos), 'contacto', 'arriba', NOMBRES).acomodo,
    ).toEqual(A)
  })

  it('el mismo valor no cambia nada; uno que no se conoce se reemplaza', () => {
    expect(cambiarAlineacionDeCampo(A, 'correo', null, NOMBRES)).toEqual(NADA)
    expect(cambiarAlineacionDeTarjeta(A, 'contacto', null, NOMBRES)).toEqual(NADA)
    expect(cambiarAlineacionDeLosCampos(A, 'contacto', 'arriba', NOMBRES)).toEqual(NADA)
    const raro: AcomodoDelAlta = {
      version: 1,
      tarjetas: A.tarjetas.map((t) => ({ ...t, alineacion_campos: 'medio' })),
    }
    expect(cambiarAlineacionDeLosCampos(raro, 'contacto', 'arriba', NOMBRES).acomodo).toEqual(A)
  })

  it('en cualquier orden deja el mismo texto, el que lee el esquema', () => {
    const unaVez = tras(
      cambiarAlineacionDeLosCampos(
        tras(cambiarAlineacionDeTarjeta(A, 'contacto', 'abajo', NOMBRES)),
        'contacto',
        'abajo',
        NOMBRES,
      ),
    )
    const alReves = tras(
      cambiarAlineacionDeTarjeta(
        tras(cambiarAlineacionDeLosCampos(A, 'contacto', 'abajo', NOMBRES)),
        'contacto',
        'abajo',
        NOMBRES,
      ),
    )
    expect(JSON.stringify(alReves)).toBe(JSON.stringify(unaVez))
    expect(JSON.stringify(esquemaDelAcomodo.parse(alReves))).toBe(JSON.stringify(alReves))
  })
})

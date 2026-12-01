import { describe, expect, it } from 'vitest'
import {
  CONTROLES_FIJOS_DEL_ALTA,
  OBLIGATORIOS_DEL_ACOMODO,
  conLugar,
  esControlFijo,
  esquemaDelAcomodo,
  lugarDeLaTarjeta,
  piezaDesde,
  textoDeLaPieza,
  type TarjetaDelAcomodo,
} from './acomodo-del-alta'
import { CLAVES_RESERVADAS_DE_LEAD } from './campo'

describe('los controles fijos', () => {
  it('son claves reservadas: ningún campo configurable se llama así', () => {
    for (const clave of CONTROLES_FIJOS_DEL_ALTA) expect(CLAVES_RESERVADAS_DE_LEAD).toContain(clave)
    expect(OBLIGATORIOS_DEL_ACOMODO.every(esControlFijo)).toBe(true)
    expect(esControlFijo('edad')).toBe(false)
  })
})

describe('la pieza del editor (`?pieza=`)', () => {
  it('va y vuelve', () => {
    for (const p of [
      { tipo: 'tarjeta', id: 'grupo-0f8f0e2c-6a3b-4d5e-9f00-0123456789ab' },
      { tipo: 'tarjeta', id: 't-3' },
      { tipo: 'campo', clave: 'telefono_principal' },
    ] as const) {
      expect(piezaDesde(textoDeLaPieza(p))).toEqual(p)
    }
  })

  it('lo que no es una pieza es nulo', () => {
    for (const texto of [null, '', 'tarjeta-', 'tarjeta-A', 'campo-1x', 'otra-cosa', 'campo-x']) {
      expect(piezaDesde(texto)).toBeNull()
    }
  })
})

describe('esquemaDelAcomodo', () => {
  const crudo = {
    version: 1,
    tarjetas: [
      {
        id: 'contacto',
        columna: 1,
        fila: 1,
        ancho: 6,
        alto: 1,
        campos: [{ clave: 'nombre', ancho: 'mitad' }],
        extra: true,
      },
    ],
  }

  it('lee sin título ni nota (los automáticos) y con una clave de más', () => {
    const leido = esquemaDelAcomodo.parse(crudo)
    expect(leido.tarjetas[0]).toMatchObject({ titulo: null, nota: null })
  })

  it('no lee otra versión, un lugar con decimales ni un ancho desconocido', () => {
    expect(esquemaDelAcomodo.safeParse({ ...crudo, version: 2 }).success).toBe(false)
    const conDecimal = { ...crudo, tarjetas: [{ ...crudo.tarjetas[0], fila: 1.5 }] }
    expect(esquemaDelAcomodo.safeParse(conDecimal).success).toBe(false)
    const otroAncho = {
      ...crudo,
      tarjetas: [{ ...crudo.tarjetas[0], campos: [{ clave: 'nombre', ancho: 'cuarto' }] }],
    }
    expect(esquemaDelAcomodo.safeParse(otroAncho).success).toBe(false)
  })
})

describe('el lugar de una tarjeta', () => {
  it('va y vuelve como pieza de la rejilla', () => {
    const t: TarjetaDelAcomodo = {
      id: 'a',
      titulo: null,
      nota: null,
      columna: 3,
      fila: 4,
      ancho: 5,
      alto: 2,
      campos: [],
    }
    expect(lugarDeLaTarjeta(t)).toEqual({ posicion: { columna: 3, fila: 4 }, ancho: 5, alto: 2 })
    expect(conLugar(t, { posicion: { columna: 7, fila: 1 }, ancho: 6, alto: 1 })).toEqual({
      ...t,
      columna: 7,
      fila: 1,
      ancho: 6,
      alto: 1,
    })
  })
})

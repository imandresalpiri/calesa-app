import { describe, expect, it } from 'vitest'
import {
  MOTIVO_DE_EXTRA_VACIO,
  claveDeTelefonoExtra,
  validarTelefonosExtra,
} from './telefonos-extra-del-alta'
import { normalizarTelefono } from './telefono'
import { MOTIVO_DE_TELEFONO_REPETIDO, motivoDeTope } from './telefonos'

const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const principal = normalizarTelefono('+591', '70011001')
const base = { maximo: 6, telefonoCc: '+591', principal: principal.ok ? principal.numero : null }

function validar(telefonos: string[], cambios: Partial<typeof base> = {}) {
  const motivos: Record<string, string> = {}
  const datos = validarTelefonosExtra(
    { ...base, ...cambios, lista: telefonos.map((telefono, i) => ({ id: ID(i), telefono })) },
    motivos,
  )
  return { datos, motivos }
}

describe('validarTelefonosExtra', () => {
  it('sin filas, nada', () => {
    expect(validar([])).toEqual({ datos: [], motivos: {} })
  })

  it('los bien escritos viajan con su id y sin los espacios de los bordes', () => {
    expect(validar([' 70011002 ', '+54 9 11 5555 0000'])).toEqual({
      datos: [
        { id: ID(0), telefono: '70011002' },
        { id: ID(1), telefono: '+54 9 11 5555 0000' },
      ],
      motivos: {},
    })
  })

  it('una fila vacía o mal escrita lo dice en su fila', () => {
    const { motivos } = validar(['', '70011002', '7001x'])
    expect(Object.keys(motivos)).toEqual([claveDeTelefonoExtra(0), claveDeTelefonoExtra(2)])
    expect(motivos[claveDeTelefonoExtra(0)]).toBe(MOTIVO_DE_EXTRA_VACIO)
  })

  it('igual al principal o a una fila anterior: ya está en este lead (la primera queda)', () => {
    const { motivos } = validar(['70011001', '70011002', '+591 700 11002'])
    expect(motivos).toEqual({
      [claveDeTelefonoExtra(0)]: MOTIVO_DE_TELEFONO_REPETIDO,
      [claveDeTelefonoExtra(2)]: MOTIVO_DE_TELEFONO_REPETIDO,
    })
  })

  it('sin principal válido, sólo se comparan entre sí', () => {
    expect(validar(['70011001'], { principal: null }).motivos).toEqual({})
  })

  it('pasar el tope lo dice en la fila que sobra, con el texto de la base; con 0, en todas', () => {
    expect(validar(['70011002', '70011003', '70011004'], { maximo: 2 }).motivos).toEqual({
      [claveDeTelefonoExtra(2)]: motivoDeTope(2),
    })
    expect(validar(['70011002'], { maximo: 0 }).motivos).toEqual({
      [claveDeTelefonoExtra(0)]: motivoDeTope(0),
    })
  })
})

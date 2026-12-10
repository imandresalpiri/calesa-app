import { describe, expect, it } from 'vitest'
import { claveDelVisorDeLaImagen, esClaveDelVisorDeLaImagen } from './clave-del-visor-de-la-imagen'

const ID = '00000000-0000-4000-8000-000000000001'
const OTRA = '00000000-0000-4000-8000-000000000002'

describe('el visor de la imagen de la tarjeta', () => {
  it('su clave', () => {
    expect(claveDelVisorDeLaImagen(ID)).toBe(`imagen-${ID}`)
  })

  it('acepta la de hoy y la de antes', () => {
    expect(esClaveDelVisorDeLaImagen(`imagen-${ID}`, ID)).toBe(true)
    expect(esClaveDelVisorDeLaImagen(`portada-${ID}`, ID)).toBe(true)
  })

  it('no la de otra cotización, ni una retirada, ni ninguna', () => {
    expect(esClaveDelVisorDeLaImagen(`imagen-${OTRA}`, ID)).toBe(false)
    expect(esClaveDelVisorDeLaImagen(`imagen-de-la-ficha-${ID}`, ID)).toBe(false)
    expect(esClaveDelVisorDeLaImagen(null, ID)).toBe(false)
  })
})

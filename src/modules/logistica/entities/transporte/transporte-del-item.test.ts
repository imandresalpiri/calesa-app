import { describe, expect, it } from 'vitest'
import {
  cambiosDeTransporteDelItem,
  contenedoresParaElItemDesde,
  fechasSeEscribenAca,
} from './transporte-del-item'

const ID = '7f9c1d2e-3a4b-4c5d-8e6f-0123456789ab'

describe('contenedoresParaElItemDesde', () => {
  it('lee los contenedores y si hay más', () => {
    expect(
      contenedoresParaElItemDesde({
        contenedores: [{ id: ID, numero: 'MRSU7841253' }],
        hay_mas: true,
      }),
    ).toEqual({ filas: [{ id: ID, numero: 'MRSU7841253' }], hayMas: true })
    expect(contenedoresParaElItemDesde({ contenedores: [], hay_mas: false })).toEqual({
      filas: [],
      hayMas: false,
    })
  })

  it('otra forma es nula', () => {
    expect(
      contenedoresParaElItemDesde({ contenedores: [{ id: 'x', numero: 'A' }], hay_mas: false }),
    ).toBeNull()
    expect(contenedoresParaElItemDesde({ contenedores: [] })).toBeNull()
    expect(contenedoresParaElItemDesde(null)).toBeNull()
  })
})

const guardado = {
  sigueAlVehiculo: false,
  contenedor: { numero: 'MSKU1234567' },
  embarque: null,
  zarpeEl: '2026-03-01',
  etaEl: '2026-04-15',
}
const igual = { contenedor: 'MSKU1234567', zarpe: '2026-03-01', eta: '2026-04-15' }

describe('cambiosDeTransporteDelItem', () => {
  it('sin cambios no manda nada', () => {
    expect(cambiosDeTransporteDelItem(guardado, igual)).toEqual({})
    expect(cambiosDeTransporteDelItem(null, { contenedor: '  ', zarpe: '', eta: '' })).toEqual({})
  })
  it('manda sólo lo que cambió y recorta el contenedor', () => {
    expect(cambiosDeTransporteDelItem(guardado, { ...igual, contenedor: ' ABCD7654321 ' })).toEqual(
      { contenedor: 'ABCD7654321' },
    )
    expect(cambiosDeTransporteDelItem(guardado, { ...igual, eta: '2026-05-01' })).toEqual({
      eta_el: '2026-05-01',
    })
  })
  it('un campo vaciado manda null', () => {
    expect(
      cambiosDeTransporteDelItem(guardado, { contenedor: '', zarpe: '', eta: '2026-04-15' }),
    ).toEqual({ contenedor: null, zarpe_el: null })
  })
  it('crear: sin transporte guardado, lo escrito', () => {
    expect(
      cambiosDeTransporteDelItem(null, { contenedor: 'X1', zarpe: '2026-01-02', eta: '' }),
    ).toEqual({
      contenedor: 'X1',
      zarpe_el: '2026-01-02',
    })
  })
  it('con embarque las fechas son suyas: no se mandan', () => {
    const enEmbarque = { ...guardado, embarque: {} }
    expect(fechasSeEscribenAca(enEmbarque)).toBe(false)
    expect(
      cambiosDeTransporteDelItem(enEmbarque, { contenedor: 'Z9', zarpe: '2027-01-01', eta: '' }),
    ).toEqual({ contenedor: 'Z9' })
  })
  it('con el vehículo no se manda nada', () => {
    const conVehiculo = { ...guardado, sigueAlVehiculo: true }
    expect(fechasSeEscribenAca(conVehiculo)).toBe(false)
    expect(
      cambiosDeTransporteDelItem(conVehiculo, { contenedor: 'Z9', zarpe: '', eta: '' }),
    ).toEqual({})
  })
})

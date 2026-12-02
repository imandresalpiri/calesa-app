import { describe, expect, it } from 'vitest'
import {
  LO_QUE_PONE_EL_ORIGEN,
  elegidoVigente,
  textoDeLoQuePoneElOrigen,
  textoDelNuevoVehiculoAbreEn,
  type OrigenEnElPerfil,
} from './campo-activo-del-perfil'

const VIN = { clave: 'vin', nombre: 'VIN' }
const MARCA = { clave: 'marca', nombre: 'Marca' }

const origen = (nombre: string, elegido: OrigenEnElPerfil['elegido']): OrigenEnElPerfil => ({
  id: nombre,
  nombre,
  tipo: 'manual',
  elegido,
})

describe('elegidoVigente', () => {
  it('lo elegido si sigue en el alta; si no, o sin elegir, nulo', () => {
    expect(elegidoVigente('vin', [MARCA, VIN])).toEqual(VIN)
    expect(elegidoVigente('kilometraje', [MARCA, VIN])).toBeNull()
    expect(elegidoVigente(null, [MARCA, VIN])).toBeNull()
  })
})

describe('textoDeLoQuePoneElOrigen', () => {
  it('nombra lo que pone el origen cuando ya se leyó', () => {
    expect(textoDeLoQuePoneElOrigen('Lote')).toBe('Lo que pone el origen (Lote)')
    expect(textoDeLoQuePoneElOrigen(null)).toBe(LO_QUE_PONE_EL_ORIGEN)
  })
})

describe('textoDelNuevoVehiculoAbreEn', () => {
  it('sin nada elegido (o nada vigente), lo que pone el origen', () => {
    expect(textoDelNuevoVehiculoAbreEn([origen('Copart', null), origen('Japón', null)])).toBe(
      LO_QUE_PONE_EL_ORIGEN,
    )
    expect(textoDelNuevoVehiculoAbreEn([])).toBe(LO_QUE_PONE_EL_ORIGEN)
  })

  it('con un solo origen, lo elegido', () => {
    expect(textoDelNuevoVehiculoAbreEn([origen('Copart', VIN)])).toBe('VIN')
  })

  it('con varios, cada elegido con su origen y, si quedan otros, que ahí manda el origen', () => {
    expect(textoDelNuevoVehiculoAbreEn([origen('Copart', VIN), origen('Japón', MARCA)])).toBe(
      'Copart: VIN · Japón: Marca',
    )
    expect(textoDelNuevoVehiculoAbreEn([origen('Copart', VIN), origen('Japón', null)])).toBe(
      'Copart: VIN · en los demás, lo que pone el origen',
    )
  })
})

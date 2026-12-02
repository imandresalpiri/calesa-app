import { describe, expect, it } from 'vitest'
import {
  CAMPO_ACTIVO_DE_FABRICA,
  claveDelCampoActivoDeVehiculos,
  esClaveDeCampo,
  esClaveDelCampoActivoDeVehiculos,
  origenDeLaClaveDeVehiculos,
} from './campo-activo-del-alta'

describe('esClaveDeCampo', () => {
  it('admite la forma del check: minúscula al principio, minúsculas, dígitos y guion bajo, de 2 a 41', () => {
    expect(esClaveDeCampo(CAMPO_ACTIVO_DE_FABRICA)).toBe(true)
    expect(esClaveDeCampo('nombre')).toBe(true)
    expect(esClaveDeCampo('c_edad_2')).toBe(true)
    expect(esClaveDeCampo(`a${'b'.repeat(40)}`)).toBe(true)
  })

  it('rechaza lo demás, como la base', () => {
    expect(esClaveDeCampo('a')).toBe(false)
    expect(esClaveDeCampo(`a${'b'.repeat(41)}`)).toBe(false)
    expect(esClaveDeCampo('X Y')).toBe(false)
    expect(esClaveDeCampo('Nombre')).toBe(false)
    expect(esClaveDeCampo('1nombre')).toBe(false)
    expect(esClaveDeCampo('atributos.notas')).toBe(false)
    expect(esClaveDeCampo('')).toBe(false)
    expect(esClaveDeCampo(null)).toBe(false)
    expect(esClaveDeCampo(3)).toBe(false)
  })
})

describe('la clave del campo activo de vehículos', () => {
  const origen = '0b8e2c1e-5a8f-4f37-9d2b-6c1f9a0e3d21'

  it('es el prefijo más el id del origen, y de ahí sale el origen', () => {
    const clave = claveDelCampoActivoDeVehiculos(origen)
    expect(clave).toBe(`vehiculos.alta.campo_activo.${origen}`)
    expect(esClaveDelCampoActivoDeVehiculos(clave)).toBe(true)
    expect(origenDeLaClaveDeVehiculos(clave)).toBe(origen)
  })

  it('rechaza lo que el check de la base rechaza', () => {
    expect(esClaveDelCampoActivoDeVehiculos('vehiculos.alta.campo_activo.')).toBe(false)
    expect(esClaveDelCampoActivoDeVehiculos('vehiculos.alta.campo_activo.manual')).toBe(false)
    expect(
      esClaveDelCampoActivoDeVehiculos(claveDelCampoActivoDeVehiculos(origen.toUpperCase())),
    ).toBe(false)
    expect(esClaveDelCampoActivoDeVehiculos('leads.alta.campo_activo')).toBe(false)
    expect(esClaveDelCampoActivoDeVehiculos(null)).toBe(false)
  })
})

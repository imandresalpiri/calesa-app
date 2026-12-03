import { describe, expect, it } from 'vitest'
import { compartidosTapados, duenoDelFlujo, quienTapa } from './propios-del-flujo'

const tipo = (id: string, nombre: string, activo = true) => ({ id, nombre, activo })

describe('compartidosTapados', () => {
  it('tapa el compartido con la clave de un propio activo, sin importar mayúsculas, tildes ni espacios', () => {
    const compartidos = [tipo('bl', 'BL'), tipo('factura', 'Factura'), tipo('poliza', 'Póliza')]
    const propios = [tipo('bl-propio', '  bl '), tipo('poliza-propia', 'poliza', false)]
    expect([...compartidosTapados(compartidos, propios)]).toEqual(['bl'])
  })

  it('sin propios no tapa nada, y un propio nunca está tapado', () => {
    expect(compartidosTapados([tipo('bl', 'BL')], []).size).toBe(0)
    expect(compartidosTapados([], [tipo('bl', 'BL')]).size).toBe(0)
  })
})

describe('duenoDelFlujo', () => {
  it('nombra el origen, sus repuestos o los proyectos sin vehículo', () => {
    expect(duenoDelFlujo('vehiculos', 'Miami')).toBe('Miami')
    expect(duenoDelFlujo('repuestos', 'Miami')).toBe('los repuestos de Miami')
    expect(duenoDelFlujo('repuestos', null)).toBe('los proyectos sin vehículo')
  })

  it('quien tapa se nombra por ese dueño', () => {
    expect(quienTapa('Miami')).toBe('el de Miami')
    expect(quienTapa(duenoDelFlujo('repuestos', null))).toBe('el de los proyectos sin vehículo')
  })
})

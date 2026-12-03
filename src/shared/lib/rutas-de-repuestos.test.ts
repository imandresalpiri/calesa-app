import { describe, expect, it } from 'vitest'
import { RUTAS, rutaDelFlujoDeRepuestos } from './rutas'

describe('Configuración de repuestos', () => {
  it('vive en Repuestos, una sub-ruta por pestaña', () => {
    expect([
      RUTAS.configuracionDeRepuestos,
      RUTAS.flujoDeRepuestos,
      RUTAS.cotizadorDeRepuestos,
      RUTAS.catalogosDeRepuestos,
    ]).toEqual([
      '/repuestos/configuracion',
      '/repuestos/configuracion/flujo',
      '/repuestos/configuracion/cotizador',
      '/repuestos/configuracion/catalogos',
    ])
  })

  it('el flujo de un origen se configura en sus Fases; el de los proyectos sin vehículo, en Repuestos', () => {
    expect(rutaDelFlujoDeRepuestos('o1', { fase: 'f1' })).toBe(
      '/configuracion/origenes/o1/fases?flujo=repuestos&fase=f1',
    )
    expect(rutaDelFlujoDeRepuestos(null, { fase: 'f1' })).toBe(
      '/repuestos/configuracion/flujo?fase=f1',
    )
  })
})

import { describe, expect, it } from 'vitest'
import { catalogoDe } from './datos-de-prueba.soporte'
import { CLAVES_MAS_USADAS, datosDelBuscador } from './datos-del-buscador'

describe('datosDelBuscador', () => {
  it('une los grupos en una lista con el título de cada grupo, en el orden del catálogo', () => {
    const datos = datosDelBuscador(catalogoDe('subasta'), { origen: 'Copart', celdas: ['Flete'] })
    expect([...new Set(datos.map((d) => d.grupo))]).toEqual([
      'Vehículo',
      'Ficha de Copart',
      'Cotización',
      'Cliente',
      'Quien comparte',
      'Empresa',
    ])
    expect(datos.find((d) => d.clave === 'celda.Flete')).toMatchObject({ grupo: 'Cotización' })
  })

  it('marca como atajo sólo los más usados que el origen ofrece', () => {
    const datos = datosDelBuscador(catalogoDe('manual'), { origen: 'Manuales', celdas: [] })
    expect(datos.filter((d) => d.atajo === true).map((d) => d.clave)).toEqual(CLAVES_MAS_USADAS)
    expect(datos.find((d) => d.clave === 'marca')?.atajo).toBeUndefined()
  })
})

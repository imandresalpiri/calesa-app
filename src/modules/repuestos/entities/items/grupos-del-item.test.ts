import { describe, expect, it } from 'vitest'
import { COLUMNAS_EDITABLES } from './celda'
import {
  COLUMNAS_FUERA_DEL_PANEL,
  GRUPOS_DEL_ITEM,
  grupoDe,
  gruposQueSeEditan,
  tarjetasDelItem,
} from './grupos-del-item'

describe('grupos del ítem', () => {
  it('cada columna editable está en un grupo, y en uno solo, o fuera del panel a propósito', () => {
    const columnas: string[] = [
      ...GRUPOS_DEL_ITEM.flatMap((g) => [...g.columnas]),
      ...COLUMNAS_FUERA_DEL_PANEL,
    ]
    expect([...columnas].sort()).toEqual([...COLUMNAS_EDITABLES].sort())
  })

  it('grupoDe sólo conoce las claves de los grupos', () => {
    expect(grupoDe('cantidades')?.titulo).toBe('Cantidades y precios')
    expect(grupoDe('panel')).toBeNull()
    expect(grupoDe(null)).toBeNull()
  })
})

describe('grupos que se editan', () => {
  it('con permiso y el proyecto abierto se editan todos', () => {
    expect(gruposQueSeEditan(true)).toEqual(['que-es', 'cantidades', 'origen'])
  })

  it('sin permiso o con el proyecto cerrado no se edita ninguno: se leen como texto', () => {
    expect(gruposQueSeEditan(false)).toEqual([])
  })
})

describe('tarjetas del ítem', () => {
  it('con costos están todas, en el orden de uso, y el historial no es tarjeta', () => {
    expect(tarjetasDelItem({ costosVer: true })).toEqual([
      'imagenes',
      'documentos',
      'notas',
      'stock',
      'compras',
    ])
  })

  it('sin repuestos.costos.ver no hay tarjeta de compras', () => {
    expect(tarjetasDelItem({ costosVer: false })).not.toContain('compras')
  })
})

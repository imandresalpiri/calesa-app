import { describe, expect, it } from 'vitest'
import {
  campoActivoDeFabrica,
  campoQueAbreActivo,
  clavesQuePuedenAbrir,
  opcionesDelCampoActivo,
} from './campo-activo-del-alta'
import { modeloDelAlta } from './modelo-del-alta'

const CLAVES = ['traer_de_la_subasta', 'titulo', 'marca', 'vin', 'lote', 'color']

describe('campoActivoDeFabrica', () => {
  it('subasta con la consulta: lo pegado; sin ella: el lote; manual: el título', () => {
    expect(campoActivoDeFabrica('subasta', true)).toBe('traer_de_la_subasta')
    expect(campoActivoDeFabrica('subasta', false)).toBe('lote')
    expect(campoActivoDeFabrica('manual', true)).toBe('titulo')
  })
})

describe('campoQueAbreActivo', () => {
  const fabrica = 'traer_de_la_subasta'

  it('la persona, luego el origen, luego la fábrica', () => {
    expect(campoQueAbreActivo({ propio: 'vin', delOrigen: 'marca', fabrica, claves: CLAVES })).toBe(
      'vin',
    )
    expect(campoQueAbreActivo({ propio: null, delOrigen: 'marca', fabrica, claves: CLAVES })).toBe(
      'marca',
    )
    expect(campoQueAbreActivo({ propio: null, delOrigen: null, fabrica, claves: CLAVES })).toBe(
      fabrica,
    )
  })

  it('uno que ya no está en el alta se salta', () => {
    expect(
      campoQueAbreActivo({ propio: 'borrado', delOrigen: 'marca', fabrica, claves: CLAVES }),
    ).toBe('marca')
    expect(
      campoQueAbreActivo({ propio: 'borrado', delOrigen: 'otro', fabrica, claves: CLAVES }),
    ).toBe(fabrica)
  })

  it('si tampoco está el de fábrica, el título', () => {
    expect(
      campoQueAbreActivo({
        propio: null,
        delOrigen: null,
        fabrica: 'lote',
        claves: ['marca', 'titulo'],
      }),
    ).toBe('titulo')
  })
})

describe('clavesQuePuedenAbrir y opcionesDelCampoActivo', () => {
  const campos = [
    {
      clave: 'color',
      etiqueta: 'Color',
      tipo: 'texto' as const,
      opciones: [],
      requerido: false,
      grupo: null,
      grupoId: null,
      ordenDelGrupo: null,
      enTarjeta: false,
      filtrable: false,
      activo: true,
      valorDefecto: null,
    },
  ]

  it('en el orden del alta; el bloque de la subasta sólo con la consulta encendida', () => {
    const modelo = modeloDelAlta({ tipo: 'subasta', apibara: true, campos })
    expect(clavesQuePuedenAbrir({ estado: 'fabrica' }, modelo, true).slice(0, 3)).toEqual([
      'traer_de_la_subasta',
      'titulo',
      'marca',
    ])
    expect(clavesQuePuedenAbrir({ estado: 'fabrica' }, modelo, false)[0]).toBe('titulo')
    const opciones = opcionesDelCampoActivo({ estado: 'fabrica' }, modelo, true)
    expect(opciones[0]).toEqual({ clave: 'traer_de_la_subasta', nombre: 'Traer de la subasta' })
    expect(opciones.at(-1)).toEqual({ clave: 'color', nombre: 'Color' })
  })
})

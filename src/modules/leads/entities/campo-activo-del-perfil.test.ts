import { describe, expect, it } from 'vitest'
import {
  opcionesConocidas,
  textoDelCampoActivoDelPerfil,
  textoDeLoDeLaEmpresa,
} from './campo-activo-del-perfil'

const deLaEmpresa = { valor: 'nombre', etiqueta: 'Nombre' }
const notas = { valor: 'notas', etiqueta: 'Notas' }

describe('los textos del perfil', () => {
  it('la fila dice lo propio o, sin elección, lo de la empresa nombrado', () => {
    expect(textoDelCampoActivoDelPerfil({ elegido: notas, deLaEmpresa })).toBe('Notas')
    expect(textoDelCampoActivoDelPerfil({ elegido: null, deLaEmpresa })).toBe(
      'Lo de la empresa (Nombre)',
    )
    expect(textoDeLoDeLaEmpresa({ elegido: notas, deLaEmpresa })).toBe('Lo de la empresa (Nombre)')
  })

  it('antes de leer, el selector ofrece lo de la empresa (valor vacío) y lo propio', () => {
    expect(opcionesConocidas({ elegido: notas, deLaEmpresa })).toEqual([
      { valor: '', etiqueta: 'Lo de la empresa (Nombre)' },
      notas,
    ])
    expect(opcionesConocidas({ elegido: null, deLaEmpresa })).toEqual([
      { valor: '', etiqueta: 'Lo de la empresa (Nombre)' },
    ])
  })
})

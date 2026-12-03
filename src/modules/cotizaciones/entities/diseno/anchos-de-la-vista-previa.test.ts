import { describe, expect, it } from 'vitest'
import { anchoConLaLetra } from '@/shared/lib/rejilla/geometria'
import {
  ANCHOS_DE_LA_VISTA_PREVIA,
  MEDIDAS_DE_LAS_VISTAS,
  vistaParaLaPantalla,
} from './anchos-de-la-vista-previa'

describe('las vistas del editor de la hoja', () => {
  it('son el celular, la laptop, la grande y el texto al 200 %', () => {
    expect(ANCHOS_DE_LA_VISTA_PREVIA).toEqual(['412', '1280', '1920', '200'])
    expect(MEDIDAS_DE_LAS_VISTAS['200']).toEqual({ ancho: 206, zoom: 2 })
  })

  it('sin ?vista= elige la que corresponde al ancho de la ventana', () => {
    expect(vistaParaLaPantalla(2560)).toBe('1920')
    expect(vistaParaLaPantalla(1920)).toBe('1920')
    expect(vistaParaLaPantalla(1919)).toBe('1280')
    expect(vistaParaLaPantalla(1280)).toBe('1280')
    expect(vistaParaLaPantalla(1279)).toBe('1280')
    expect(vistaParaLaPantalla(1024)).toBe('1280')
    expect(vistaParaLaPantalla(1023)).toBe('412')
  })

  it('la laptop y la grande siguen la letra del navegador; los celulares, no', () => {
    expect(ANCHOS_DE_LA_VISTA_PREVIA.filter((v) => MEDIDAS_DE_LAS_VISTAS[v].conLaLetra)).toEqual([
      '1280',
      '1920',
    ])
  })

  it('con cualquier letra, a la laptop le quedan los 64 rem en que la hoja deja de apilar', () => {
    for (const letra of [16, 18, 20, 24]) {
      // El relleno del lienzo: 1 rem a cada lado.
      const queda = anchoConLaLetra(MEDIDAS_DE_LAS_VISTAS['1280'].ancho, letra) - 2 * letra
      expect(queda).toBeGreaterThanOrEqual(64 * letra)
    }
  })
})

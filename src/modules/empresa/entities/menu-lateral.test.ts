import { describe, expect, it } from 'vitest'
import type { ListaDeLogos, VarianteDelLogo } from './logos'
import {
  idDelLogoDelMenu,
  logoDelMenu,
  logoDelMenuDeLaLista,
  logoElegidoDeLaLista,
  menuLogoDeLaVariante,
  textoDelLogoDelMenu,
} from './menu-lateral'

const VARIANTE = '0b6f6c1e-3a1d-4c55-9f43-2f6a4c1c9e10'

const fija = (id: 'principal' | 'oscuro', ruta: string | null): VarianteDelLogo => ({
  id,
  nombre: id === 'principal' ? 'Principal' : 'Para fondo oscuro',
  ruta,
  tipo: ruta ? 'png' : null,
  ancho: null,
  alto: null,
  actualizadoEn: null,
  uso: id,
})
const propia = (id: string, nombre: string, ruta: string | null): VarianteDelLogo => ({
  id,
  nombre,
  ruta,
  tipo: ruta ? 'png' : null,
  ancho: 10,
  alto: 10,
  actualizadoEn: '2026-12-10T10:00:00Z',
  uso: null,
})
const lista = (principal: string | null, oscura: string | null, ...propias: VarianteDelLogo[]) =>
  ({
    tope: 12,
    variantes: [fija('principal', principal), fija('oscuro', oscura), ...propias],
  }) satisfies ListaDeLogos

describe('logoDelMenu', () => {
  it('lo elegido va en los dos temas; si no, el par Principal + «Para fondo oscuro» de siempre', () => {
    expect(
      logoDelMenu({ logoRuta: 'a.png', logoOscuroRuta: 'o.png', menuLogoRuta: 'm.png' }),
    ).toEqual({ ruta: 'm.png', rutaOscura: null, elegido: true })
    expect(logoDelMenu({ logoRuta: 'a.png', logoOscuroRuta: 'o.png', menuLogoRuta: null })).toEqual(
      { ruta: 'a.png', rutaOscura: 'o.png', elegido: false },
    )
  })

  it('sin ningún logo, nulo (el glifo); sólo el oscuro, el par sin el claro', () => {
    expect(logoDelMenu({ logoRuta: null, logoOscuroRuta: null, menuLogoRuta: null })).toBeNull()
    expect(logoDelMenu({ logoRuta: null, logoOscuroRuta: 'o.png', menuLogoRuta: null })).toEqual({
      ruta: null,
      rutaOscura: 'o.png',
      elegido: false,
    })
  })
})

describe('la columna y la lista de logos', () => {
  it('nulo es el Principal, ida y vuelta', () => {
    expect(idDelLogoDelMenu(null)).toBe('principal')
    expect(idDelLogoDelMenu('oscuro')).toBe('oscuro')
    expect(menuLogoDeLaVariante('principal')).toBeNull()
    expect(menuLogoDeLaVariante(VARIANTE)).toBe(VARIANTE)
  })

  it('la elegida con archivo; sin archivo o quitada, el Principal; sin ninguno, «Sin logo»', () => {
    const conMonocromo = lista('a.png', null, propia(VARIANTE, 'Monocromo', 'm.png'))
    expect(logoElegidoDeLaLista(conMonocromo, VARIANTE)?.nombre).toBe('Monocromo')
    expect(textoDelLogoDelMenu(conMonocromo, null)).toBe('Principal')
    expect(textoDelLogoDelMenu(conMonocromo, 'oscuro')).toBe('Principal')
    expect(textoDelLogoDelMenu(lista('a.png', null), VARIANTE)).toBe('Principal')
    expect(
      textoDelLogoDelMenu(lista(null, null, propia(VARIANTE, 'Sin archivo', null)), VARIANTE),
    ).toBe('Sin logo')
  })

  it('la muestra resuelve como la base: la elegida sola o el par', () => {
    const todas = lista('a.png', 'o.png', propia(VARIANTE, 'Monocromo', 'm.png'))
    expect(logoDelMenuDeLaLista(todas, VARIANTE)).toEqual({
      ruta: 'm.png',
      rutaOscura: null,
      elegido: true,
    })
    expect(logoDelMenuDeLaLista(todas, 'oscuro')).toEqual({
      ruta: 'o.png',
      rutaOscura: null,
      elegido: true,
    })
    expect(logoDelMenuDeLaLista(todas, 'principal')).toEqual({
      ruta: 'a.png',
      rutaOscura: 'o.png',
      elegido: false,
    })
    expect(logoDelMenuDeLaLista(lista(null, null), 'principal')).toBeNull()
  })
})

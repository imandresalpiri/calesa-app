// El logo del menú lateral (docs/GLOSARIO.md › «Logo del menú lateral»): las columnas `ajustes_empresa.menu_logo` (nulo = el Principal, `'oscuro'` o el id
// de una variante) y `menu_mostrar`. Las cambia `empresa_guardar_menu_lateral()` con `empresa.ajustes.gestionar` y la misma versión de la fila que el resto de
// Empresa; `logo_variante_quitar()` vuelve al Principal si quita la elegida. El marco lo lee ya resuelto (`menu_logo_ruta` de `web.ajustes_acceso()`); la
// tarjeta «Menú lateral», de la lista de logos. Puro.
import type { Ajustes } from './ajustes'
import { conArchivo, ID_DE_LA_OSCURA, ID_DE_LA_PRINCIPAL, type ListaDeLogos } from './logos'

// El modal de la tarjeta en la URL (`?panel=menu-lateral`).
export const PANEL_DEL_MENU_LATERAL = 'menu-lateral'

export const TEXTO_SIN_LOGO_EN_EL_MENU = 'Sin logo'

// Lo que dibuja el menú: un logo en los dos temas (una variante elegida, también «Para fondo oscuro») o el par Principal + «Para fondo oscuro» de
// siempre, que el tema elige por CSS. `elegido`: es una variante elegida y no el par. Nulo: ningún logo (el glifo).
export type LogoDelMenu = { ruta: string | null; rutaOscura: string | null; elegido: boolean }

export function logoDelMenu(
  ajustes: Pick<Ajustes, 'logoRuta' | 'logoOscuroRuta' | 'menuLogoRuta'>,
): LogoDelMenu | null {
  if (ajustes.menuLogoRuta) {
    return { ruta: ajustes.menuLogoRuta, rutaOscura: null, elegido: true }
  }
  if (ajustes.logoRuta === null && ajustes.logoOscuroRuta === null) return null
  return { ruta: ajustes.logoRuta, rutaOscura: ajustes.logoOscuroRuta, elegido: false }
}

// El id de la lista de logos que nombra la columna: nulo es el Principal.
export const idDelLogoDelMenu = (menuLogo: string | null): string => menuLogo ?? ID_DE_LA_PRINCIPAL

// Lo que se guarda al elegir una de la lista: el Principal es nulo (lo de siempre, con su par oscuro).
export const menuLogoDeLaVariante = (id: string): string | null =>
  id === ID_DE_LA_PRINCIPAL ? null : id

// La elegida, si tiene archivo; si no (o ya no está), el Principal, como resuelve la base. Nula: ningún logo con archivo.
export function logoElegidoDeLaLista(
  lista: ListaDeLogos,
  menuLogo: string | null,
): (ListaDeLogos['variantes'][number] & { ruta: string }) | null {
  const conElArchivo = conArchivo(lista)
  const id = idDelLogoDelMenu(menuLogo)
  return (
    conElArchivo.find((v) => v.id === id) ??
    conElArchivo.find((v) => v.id === ID_DE_LA_PRINCIPAL) ??
    null
  )
}

// El valor «Logo» de la tarjeta: el nombre de la que usa el menú, o «Sin logo».
export const textoDelLogoDelMenu = (lista: ListaDeLogos, menuLogo: string | null): string =>
  logoElegidoDeLaLista(lista, menuLogo)?.nombre ?? TEXTO_SIN_LOGO_EN_EL_MENU

// Lo que dibujaría el menú con la de id `id` de la lista (la muestra de la tarjeta y del modal), con la misma regla que `logoDelMenu()`.
export function logoDelMenuDeLaLista(lista: ListaDeLogos, id: string): LogoDelMenu | null {
  const conElArchivo = conArchivo(lista)
  const rutaDe = (cual: string) => conElArchivo.find((v) => v.id === cual)?.ruta ?? null
  const elegida = id === ID_DE_LA_PRINCIPAL ? null : rutaDe(id)
  return logoDelMenu({
    logoRuta: rutaDe(ID_DE_LA_PRINCIPAL),
    logoOscuroRuta: rutaDe(ID_DE_LA_OSCURA),
    menuLogoRuta: elegida,
  })
}

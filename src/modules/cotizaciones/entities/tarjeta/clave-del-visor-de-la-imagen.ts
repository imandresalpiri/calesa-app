// La clave del visor de la imagen de la tarjeta en `?visor=` (`docs/COTIZADOR.md` › «La imagen de la tarjeta»): una por lugar, así la tarjeta de una ficha y el
// resumen abierto de la misma cotización no abren dos visores. La lista de cotizaciones no tiene visor: su imagen abre «Compartir».
export type LugarDeLaImagen = 'resumen' | 'ficha'

const PREFIJOS: Record<LugarDeLaImagen, readonly [string, ...string[]]> = {
  // El segundo es el de antes, que sigue en enlaces guardados.
  resumen: ['imagen-', 'portada-'],
  ficha: ['imagen-de-la-ficha-'],
}

// La clave con que se abre el visor de esa cotización en ese lugar: `imagen-<id>` en el resumen, `imagen-de-la-ficha-<id>` en la tarjeta de una ficha.
export const claveDelVisorDeLaImagen = (id: string, lugar: LugarDeLaImagen): string =>
  `${PREFIJOS[lugar][0]}${id}`

// Si una clave de `?visor=` abre el visor de esa cotización en ese lugar.
export const esClaveDelVisorDeLaImagen = (
  clave: string | null,
  id: string,
  lugar: LugarDeLaImagen,
): boolean => PREFIJOS[lugar].some((prefijo) => clave === `${prefijo}${id}`)

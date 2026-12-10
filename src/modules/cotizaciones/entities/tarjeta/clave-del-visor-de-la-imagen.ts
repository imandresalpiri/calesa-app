// La clave del visor de la imagen de la tarjeta en `?visor=` (`docs/COTIZADOR.md` › «La imagen de la tarjeta»): sólo la miniatura del resumen tiene visor; la
// imagen de una tarjeta abre «Compartir».

// El segundo es el de antes, que sigue en enlaces guardados.
const PREFIJOS = ['imagen-', 'portada-'] as const

// La clave con que se abre el visor de esa cotización.
export const claveDelVisorDeLaImagen = (id: string): string => `${PREFIJOS[0]}${id}`

// Si una clave de `?visor=` abre el visor de esa cotización.
export const esClaveDelVisorDeLaImagen = (clave: string | null, id: string): boolean =>
  PREFIJOS.some((prefijo) => clave === `${prefijo}${id}`)

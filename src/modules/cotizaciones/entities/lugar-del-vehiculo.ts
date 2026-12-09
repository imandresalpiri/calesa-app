import type { SeccionDeHoja } from './hoja'

// Dónde dibuja la hoja la tarjeta del vehículo (docs/GLOSARIO.md › «Lugar del vehículo»): en su pieza, la de una sección principal, o suelta, primera y a todo el
// ancho. Sin la pieza (todo diseño de antes) va siempre suelta; con ella, suelta sólo en la vista apilada (la hoja bajo 64 rem), donde la pieza se esconde por
// CSS (`clases-de-la-rejilla.ts`). Puras.
const esElVehiculo = (i: SeccionDeHoja['items'][number]) => i.tipo === 'vehiculo'

// Ninguna sección principal trae la pieza: la tarjeta va suelta a todo tamaño.
export const vehiculoSuelto = (secciones: readonly SeccionDeHoja[]): boolean =>
  !secciones.some((s) => s.presentacion === 'principal' && s.items.some(esElVehiculo))

// La única pieza de la sección es la del vehículo: en la vista apilada la sección entera se esconde (la tarjeta ya va suelta arriba).
export const soloConElVehiculo = (seccion: Pick<SeccionDeHoja, 'items'>): boolean =>
  seccion.items.length > 0 && seccion.items.every(esElVehiculo)

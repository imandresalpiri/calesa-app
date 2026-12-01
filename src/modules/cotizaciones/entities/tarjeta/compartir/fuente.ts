// De dónde sale lo que «Compartir» muestra: una cotización (`?panel=compartir`, la de siempre) o un vehículo sin ninguna cotización que quien mira vea
// (`?panel=compartir-vehiculo`: sus fotos y un texto sin las variables de la cotización). Cada fuente tiene sus rutas de lectura bajo su propia página
// (`/cotizaciones/<id>/compartir…` y `/vehiculos/<id>/compartir…`), con la misma forma. Sin I/O.
import { RUTAS } from '@/shared/lib/rutas'
import { rutaDeLaCotizacion } from '../../ruta-de-la-hoja'

export type FuenteDeCompartir =
  { tipo: 'cotizacion'; id: string } | { tipo: 'vehiculo'; id: string }

export const deLaCotizacion = (id: string): FuenteDeCompartir => ({ tipo: 'cotizacion', id })
export const delVehiculo = (id: string): FuenteDeCompartir => ({ tipo: 'vehiculo', id })

// La página bajo la que cuelgan las lecturas de «Compartir» de esa fuente.
export const rutaDeLaFuente = (fuente: FuenteDeCompartir): string =>
  fuente.tipo === 'cotizacion' ? rutaDeLaCotizacion(fuente.id) : `${RUTAS.vehiculos}/${fuente.id}`

// La clave que identifica a la fuente en lo que se guarda en memoria (una por apertura).
export const claveDeLaFuente = (fuente: FuenteDeCompartir): string =>
  `${fuente.tipo === 'cotizacion' ? 'c' : 'v'}:${fuente.id}`

// Dónde se agregan fotos a un vehículo que no tiene: su ficha con «Editar imágenes» abierto.
export const rutaParaAgregarFotos = (vehiculoId: string): string =>
  `${RUTAS.vehiculos}/${vehiculoId}?panel=imagenes`

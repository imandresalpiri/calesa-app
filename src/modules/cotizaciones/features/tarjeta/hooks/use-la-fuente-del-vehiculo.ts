'use client'

import { pedirLaCotizacionDelVehiculo } from '../../../areas/tarjeta/composicion-compartir.client'
import {
  deLaCotizacion,
  delVehiculo,
  type FuenteDeCompartir,
} from '../../../entities/tarjeta/compartir/fuente'
import { useParteDeCompartir } from './use-parte-de-compartir'

// De dónde sale lo que «Compartir» de un vehículo muestra: la cotización con que abre (la aprobada o la más reciente que quien mira ve) o, sin ninguna, el vehículo
// mismo. Se lee una vez por apertura, antes de pedir lo demás (`vehiculoId` nulo: no lee). Mientras lee o si falla, no hay fuente.
export function useLaFuenteDelVehiculo(vehiculoId: string | null) {
  const { parte, reintentar } = useParteDeCompartir(
    (senal) => pedirLaCotizacionDelVehiculo(vehiculoId ?? '', senal),
    vehiculoId,
  )
  let fuente: FuenteDeCompartir | null = null
  if (vehiculoId !== null && parte.estado === 'listo') {
    fuente = parte.dato === null ? delVehiculo(vehiculoId) : deLaCotizacion(parte.dato)
  }
  return { parte, reintentar, fuente }
}

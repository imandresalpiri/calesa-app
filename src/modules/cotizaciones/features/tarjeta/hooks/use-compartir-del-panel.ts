'use client'

import type { ErrorApp } from '@/shared/lib/errores'
import { deLaCotizacion, type FuenteDeCompartir } from '../../../entities/tarjeta/compartir/fuente'
import { esIdDeCotizacion } from '../../../entities/tarjeta/compartir/url'
import type { ParteDeCompartir } from './use-parte-de-compartir'
import { useCompartirLaCotizacion } from './use-compartir-la-cotizacion'
import { useLaFuenteDelVehiculo } from './use-la-fuente-del-vehiculo'

// De qué es el panel: de una cotización (`cotizacionId`) o de un vehículo (`vehiculoId`).
export type DeQueEsElPanel =
  | { cotizacionId: string; vehiculoId?: undefined }
  | { vehiculoId: string; cotizacionId?: undefined }

const noSeVe = (parte: ParteDeCompartir<unknown>): parte is { estado: 'error'; error: ErrorApp } =>
  parte.estado === 'error' && parte.error.codigo === 'no_encontrado'

// El id si puede ser el de algo (un guid); si no, nulo y el panel dice «No tienes acceso» sin pedir nada.
const idValido = (id: string | undefined): string | null =>
  id !== undefined && esIdDeCotizacion(id) ? id : null

// La fuente de un panel de cotización: la suya, si el id vale.
function laFuenteDeLaCotizacion(id: string | null): FuenteDeCompartir | null {
  return id === null ? null : deLaCotizacion(id)
}

// Lo que el panel de «Compartir» arma de su origen: lo de `useCompartirLaCotizacion()` con su fuente (la cotización dada o, en un vehículo, la que lee o él mismo), lo que
// leyó el vehículo (para decir si falló) y de qué no se tiene acceso (`sinAcceso`: la cotización, el vehículo o nada).
export function useCompartirDelPanel(origen: DeQueEsElPanel) {
  const deVehiculo = origen.vehiculoId !== undefined
  const idDelVehiculo = idValido(origen.vehiculoId)
  const idDeLaCotizacion = idValido(origen.cotizacionId)
  const delVehiculo = useLaFuenteDelVehiculo(idDelVehiculo)
  const c = useCompartirLaCotizacion(
    deVehiculo ? delVehiculo.fuente : laFuenteDeLaCotizacion(idDeLaCotizacion),
  )
  const datosNoSeVen = noSeVe(c.datos.parte)
  const sinAcceso = deVehiculo
    ? idDelVehiculo === null || noSeVe(delVehiculo.parte) || datosNoSeVen
    : idDeLaCotizacion === null || datosNoSeVen
  return {
    c,
    deVehiculo: deVehiculo ? delVehiculo : null,
    sinAcceso: sinAcceso ? (deVehiculo ? ('vehiculo' as const) : ('cotizacion' as const)) : null,
  }
}

'use client'

import { useBusquedaDelBloque } from '@/shared/ui/ficha-en-bloques/use-busqueda-del-bloque'
import { CLAVE_DE_BUSQUEDA_EN_LA_FICHA } from '../../../entities/listado/listado'

// La búsqueda del bloque «Cotizaciones» de la ficha del lead (`?buscar_cotizaciones=`): una sola para la lupa del título y las tarjetas, así
// «Limpiar búsqueda» devuelve el foco al campo de la lupa.
export function useBusquedaDeLasCotizacionesDelLead() {
  return useBusquedaDelBloque(CLAVE_DE_BUSQUEDA_EN_LA_FICHA)
}

'use client'

import { LupaDelBloque } from '@/shared/ui/ficha-en-bloques/lupa-del-bloque'
import type { BusquedaDelBloque } from '@/shared/ui/ficha-en-bloques/use-busqueda-del-bloque'

// La lupa del título del bloque «Cotizaciones» de la ficha del lead: busca por número («#12» o «12»), título o vehículo.
export function LupaDeLasCotizacionesDelLead({ busqueda }: { busqueda: BusquedaDelBloque }) {
  return (
    <LupaDelBloque bloque="Cotizaciones" marcador="Número, título o vehículo" busqueda={busqueda} />
  )
}

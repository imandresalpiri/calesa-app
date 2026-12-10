'use client'

import { useLecturaDeLaBusqueda } from '@/shared/ui/ficha-en-bloques/use-lectura-de-la-busqueda'
import { leerTarjetasDelLead } from '../../../areas/listado/composicion.client'

// Las cotizaciones del lead que coinciden con el término de la lupa (número, título o vehículo), desde el navegador: sólo cuenta la última
// respuesta y lo anterior queda atenuado mientras llega otra (`useLecturaDeLaBusqueda`). Sin término no lee.
export function useTarjetasBuscadasDelLead(leadId: string, termino: string | null) {
  return useLecturaDeLaBusqueda(termino, (texto) => leerTarjetasDelLead(leadId, texto))
}

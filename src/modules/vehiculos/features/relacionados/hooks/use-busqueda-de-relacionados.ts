'use client'

import {
  useLecturaDeLaBusqueda,
  type EstadoDeLaBusqueda,
} from '@/shared/ui/ficha-en-bloques/use-lectura-de-la-busqueda'
import { buscarRelacionadosDelLead } from '../../../composicion.client'
import { gruposALaVista, type RelacionadosDelLead } from '../../../entities/relacionados'

// Qué se dibuja en lugar de los grupos: nada (los grupos de lo encontrado), el esqueleto (la primera lectura), el fallo o el vacío por
// búsqueda («Nada con «…»»).
export type VistaDeLaBusqueda = 'grupos' | 'esqueleto' | 'fallo' | 'vacio'

// Lo que mandó el servidor (a lo sumo tres filas por grupo y sus conteos): si cambia (una acción revalidó la ficha), se vuelve a buscar.
const versionDe = (datos: RelacionadosDelLead) => JSON.stringify(datos.grupos)

function vistaDe(
  estado: EstadoDeLaBusqueda,
  encontrados: RelacionadosDelLead | null,
): VistaDeLaBusqueda {
  if (estado === 'error') {
    return 'fallo'
  }
  if (encontrados === null) {
    return 'esqueleto'
  }
  return gruposALaVista(encontrados.grupos).length > 0 ? 'grupos' : 'vacio'
}

// La búsqueda del bloque «Vehículos» de la ficha del lead (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): el mismo resumen, leído en la
// base con el término (título, VIN o lote), sólo con lo que coincide y quien mira ve, con el conteo hasta «10+». Tiene la forma de lo de
// siempre, así que se dibuja con los mismos grupos, filas y acciones.
export function useBusquedaDeRelacionados({
  datos,
  termino,
}: {
  // Lo que mandó el servidor para el bloque.
  datos: RelacionadosDelLead
  // El término de la URL (`useBusquedaDelBloque`); nulo: no se busca.
  termino: string | null
}) {
  const lectura = useLecturaDeLaBusqueda(
    termino,
    (texto) => buscarRelacionadosDelLead({ leadId: datos.leadId, texto }),
    versionDe(datos),
  )
  const encontrados = lectura.estado === 'error' ? null : lectura.datos
  return {
    // Con término, lo encontrado (o, mientras llega la primera lectura, lo de siempre detrás del esqueleto).
    datos: termino === null ? datos : (encontrados ?? datos),
    vista: termino === null ? 'grupos' : vistaDe(lectura.estado, encontrados),
    leyendo: termino !== null && lectura.estado === 'leyendo',
    reintentar: lectura.reintentar,
  }
}

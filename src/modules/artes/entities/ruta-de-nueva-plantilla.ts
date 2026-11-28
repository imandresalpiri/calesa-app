// «Crear una nueva» de «Compartir la cotización»: abre `/artes` con «Nueva plantilla» en el origen de la cotización y esa cotización como
// vehículo de ejemplo (`?panel=nueva&origen=<id>&ejemplo=<cotización>`), en otra pestaña. La página resuelve en el servidor el vehículo y el
// lead de la cotización (si quien mira los ve) y, al crear en ese origen, el modal deja recordada la elección antes de abrir el editor. Un id
// que no es un guid se ignora: se abre «Nueva plantilla» sin ejemplo. Puro.
import type { Route } from 'next'
import { z } from 'zod'
import type { ParametrosDeUrl } from '@/shared/lib/filtros'
import type { EjemploElegido } from './datos/ejemplo-elegido'
import { PANEL_NUEVA_PLANTILLA } from './paneles'

export const CLAVE_DEL_EJEMPLO = 'ejemplo'

const esquemaDelId = z.guid()

export function rutaDeNuevaPlantilla({
  origenId,
  cotizacionId,
}: {
  origenId: string
  cotizacionId: string | null
}): Route {
  const parametros = new URLSearchParams({ panel: PANEL_NUEVA_PLANTILLA })
  if (esquemaDelId.safeParse(origenId).success) {
    parametros.set('origen', origenId)
  }
  if (cotizacionId !== null && esquemaDelId.safeParse(cotizacionId).success) {
    parametros.set(CLAVE_DEL_EJEMPLO, cotizacionId)
  }
  return `/artes?${parametros.toString()}` as Route
}

// La cotización de ejemplo que pide la URL de `/artes`: sólo con «Nueva plantilla» abierto y un guid; si no, ninguna.
export function cotizacionDelEjemploPedida(parametros: ParametrosDeUrl): string | null {
  if (parametros['panel'] !== PANEL_NUEVA_PLANTILLA) {
    return null
  }
  const leido = esquemaDelId.safeParse(parametros[CLAVE_DEL_EJEMPLO])
  return leido.success ? leido.data : null
}

// Lo que el servidor resolvió de esa cotización: el origen donde vale y la elección que se recuerda al crear.
export type EjemploDeNuevaPlantilla = { origenId: string; eleccion: EjemploElegido }

// La elección que se recuerda al crear: sólo si la plantilla nace en el origen de la cotización (en otro, su vehículo no se ve).
export function eleccionAlCrear(
  ejemplo: EjemploDeNuevaPlantilla | null,
  origenId: string,
): EjemploElegido | null {
  return ejemplo !== null && ejemplo.origenId === origenId ? ejemplo.eleccion : null
}

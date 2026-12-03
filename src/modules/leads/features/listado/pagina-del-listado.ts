import 'server-only'
import { ok, type Resultado } from '@/shared/lib/errores'
import { leerPorTramos, cursorDelModo } from '@/shared/lib/filtros/tramos'
import type { Cursor } from '@/shared/lib/paginacion'
import { buscarLeads } from '../../composicion'
import type { PaginaDeLeads } from '../../entities/candidatos'
import type { TramoDeLeads } from '../../entities/condiciones-por-grupo'
import type { CondicionDeLead } from '../../entities/filtros'
import type { OrdenDelListado } from '../../entities/listado'

// Una página del listado: si los filtros filtran, los que cumplen; si ordenan (`?modo=ordenar`), primero los que cumplen y después el resto, cada grupo en el orden de
// siempre (`leerPorTramos`: a lo sumo dos lecturas, en serie). `orden` dice cuántas filas de la página cumplen; nulo si filtra.
export async function leerPaginaDeLeads(pedido: {
  ordena: boolean
  condicionesDe: (tramo: TramoDeLeads) => CondicionDeLead[]
  cursor: Cursor | null
  tamano: number
  clavesDeTabla: readonly string[]
}): Promise<Resultado<PaginaDeLeads & { orden: OrdenDelListado | null }>> {
  const { ordena, condicionesDe, tamano, clavesDeTabla } = pedido
  const cursor = cursorDelModo(pedido.cursor, ordena)
  const leerTramo = (tramo: TramoDeLeads) => {
    const condiciones = condicionesDe(tramo)
    return (pagina: { cursor: Cursor | null; tamano: number }) =>
      buscarLeads({ ...pagina, condiciones, clavesDeTabla })
  }
  if (!ordena) {
    const leida = await leerTramo('cumplen')({ cursor, tamano })
    return leida.ok ? ok({ ...leida.data, orden: null }) : leida
  }
  const leida = await leerPorTramos({
    cursor,
    tamano,
    leer: { cumplen: leerTramo('cumplen'), resto: leerTramo('resto') },
    claves: { instanteDe: (lead) => lead.creadoEn, idDe: (lead) => lead.id },
  })
  if (!leida.ok) {
    return leida
  }
  const { cumplen, ...pagina } = leida.data
  return ok({ ...pagina, orden: { cumplen } })
}

import 'server-only'
import { fallo, ok } from '@/shared/lib/errores'
import { leerPorTramos, type LectorDeTramo } from '@/shared/lib/filtros/tramos'
import type { Cursor } from '@/shared/lib/paginacion'
import { conElTramoDelCierre, instanteDelCierre } from '../../entities/cursor-del-cierre'
import type { BuscadorDelInventarioConOrden } from '../../entities/repositorios'
import type { Vehiculo } from '../../entities/vehiculo'
import { FILTROS_RECHAZADOS, leerPorLaFuncion } from './inventario'
import { buscarVehiculos } from './listado'

// La página del inventario como la pide su modo (`docs/UX.md` › «Filtrar | Ordenar»): si los filtros filtran, la de siempre; si ordenan, primero los que cumplen y
// después el resto (`p_cumplen`), cada tramo por sus índices y en el orden elegido: a lo sumo dos lecturas, en serie. La búsqueda y las no ganadas que no se piden
// quitan en los dos. Los dos tramos van por `vehiculos_inventario()`, también para quien ve «todos»: con un solo predicado, cada vehículo está en un grupo y en uno
// solo; por eso un rechazo de los filtros es un error y no una vuelta a la tabla.
export const getInventarioConOrden: BuscadorDelInventarioConOrden = async (pedido) => {
  const { ordena, ...deSiempre } = pedido
  if (!ordena) {
    const leida = await buscarVehiculos(deSiempre)
    return leida.ok ? ok({ ...leida.data, porFiltros: null }) : leida
  }
  const { origenId, condiciones, orden = 'reciente', cursor, tamano } = deSiempre
  const porElCierre = orden === 'cierre'
  // Por el cierre, todo cursor dice su tramo: el del pedido ya lo trae; el que empieza por el final de un grupo, el último.
  const conSuTramo = (uno: Cursor | null) =>
    uno === cursor ? cursor : uno && porElCierre ? { ...uno, tramo: 2 as const } : uno
  const tramo =
    (cumplen: boolean): LectorDeTramo<Vehiculo, never> =>
    async (pagina) => {
      const leida = await leerPorLaFuncion({
        origenId,
        condiciones,
        orden,
        cursor: conSuTramo(pagina.cursor),
        tamano: pagina.tamano,
        cumplen,
      })
      if (leida === FILTROS_RECHAZADOS) {
        return fallo(
          'inesperado',
          'No pudimos ordenar el inventario por estos filtros. Quita alguno o recarga para volver a intentar.',
        )
      }
      return leida.ok ? ok({ ...leida.data, recorrido: null }) : leida
    }
  const leida = await leerPorTramos({
    cursor,
    tamano,
    leer: { cumplen: tramo(true), resto: tramo(false) },
    claves: {
      instanteDe: porElCierre ? instanteDelCierre : (fila) => fila.creadoEn,
      idDe: (fila) => fila.id,
    },
  })
  if (!leida.ok) {
    return leida
  }
  const { filas, siguiente, anterior, cumplen } = leida.data
  const pagina = { filas, siguiente, anterior }
  return ok({ ...(porElCierre ? conElTramoDelCierre(pagina) : pagina), porFiltros: { cumplen } })
}

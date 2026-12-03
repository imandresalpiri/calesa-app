import 'server-only'
import { ok, type Resultado } from '@/shared/lib/errores'
import type { ValoresDeFiltros } from '@/shared/lib/filtros'
import type { Permisos } from '@/shared/lib/permisos'
import { leerCarteraCorta } from '../../composicion'
import type { CampoDeLead } from '../../entities/campo'
import type { TipoDeLeadEnCatalogo } from '../../entities/catalogos'
import { condicionesDelTramo, type TramoDeLeads } from '../../entities/condiciones-por-grupo'
import { condicionesDeLeads, type CondicionDeLead } from '../../entities/filtros'
import { leerMiosDeLaCartera, pideLaCartera } from '../../entities/fuente-del-listado'
import { idsDelNumeroBuscado } from './ids-del-numero'

// Lo que el listado y la exportación necesitan para armar las condiciones de lo que la persona filtró: el lead que tiene el número buscado y de dónde se lee
// «míos». Quien ve sólo lo propio lo lee de su cartera (`fuenteDelListado`): cuesta lo que pesa, no cuántos leads hay. Quien ve «todos» también, si su cartera
// es corta (5a-5: una supervisora con 3 leads propios, de 82 a 5 ms con 212.000 leads); se le pregunta a la base sólo si va a leer «míos» (o filtra por un
// campo privado, que lo vuelve «míos»), en paralelo con el número. Devuelve la función que arma las condiciones de unos filtros: el listado la usa también para
// los tachados ocultos, con los mismos números y la misma cartera, y para el `resto` de un listado que ordena por sus filtros, con el mismo reloj (sin decir el tramo,
// los que cumplen: lo que se lista al filtrar y lo que se exporta).
export async function condicionesDeLaPersona(entrada: {
  campos: readonly CampoDeLead[]
  valores: ValoresDeFiltros
  permisos: Permisos
  zona: string
  tipos: readonly TipoDeLeadEnCatalogo[]
  soloMios: boolean
  puedeVerTodos: boolean
}): Promise<Resultado<(aplicados: ValoresDeFiltros, tramo?: TramoDeLeads) => CondicionDeLead[]>> {
  const { campos, valores, permisos, zona, tipos, soloMios, puedeVerTodos } = entrada
  const preguntaPorLaCartera =
    puedeVerTodos && pideLaCartera(condicionesDeLeads(campos, valores, { zona, soloMios, tipos }))
  const [ids, carteraCorta] = await Promise.all([
    idsDelNumeroBuscado(valores, permisos),
    preguntaPorLaCartera ? leerCarteraCorta() : false,
  ])
  if (!ids.ok) {
    return ids
  }
  const opciones = {
    zona,
    soloMios,
    desdeLaCartera: !puedeVerTodos,
    idsDelNumero: ids.data,
    tipos,
    // «Sin seguimiento» (hace más de 24 h) y «Último seguimiento» se miden con el reloj del servidor, el mismo del bloque de Inicio.
    ahora: new Date().toISOString(),
  }
  return ok((aplicados, tramo = 'cumplen') => {
    const condiciones = condicionesDelTramo(
      condicionesDeLeads(campos, aplicados, opciones),
      soloMios,
      tramo,
    )
    return carteraCorta ? leerMiosDeLaCartera(condiciones) : condiciones
  })
}

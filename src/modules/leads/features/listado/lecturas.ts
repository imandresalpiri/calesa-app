import 'server-only'
import type { ConteoAcotado } from '@/shared/lib/conteo'
import { ok, type Resultado } from '@/shared/lib/errores'
import {
  CLAVE_DE_CURSOR,
  CLAVE_DE_POR_PAGINA,
  leerFiltros,
  ordenaDeVerdad,
  type EsquemaDeFiltros,
} from '@/shared/lib/filtros'
import type { ParametrosDeUrl, ValoresDeFiltros } from '@/shared/lib/filtros'
import {
  leerCursor,
  leerPorPagina,
  tamanoDePagina,
  tamanosHasta,
  type Pagina,
} from '@/shared/lib/paginacion'
import { puede, type Permisos } from '@/shared/lib/permisos'
import { unParametro } from '@/shared/lib/rutas'
import {
  contarLeadsHasta,
  leerCatalogosDeLead,
  leerEmbudos,
  leerEtiquetas,
  leerLayoutDeLeads,
  leerTarjetasDeLaPagina,
} from '../../composicion'
import type { TipoDeLeadEnCatalogo } from '../../entities/catalogos'
import type { OrigenConEstado } from '../../entities/ficha'
import type { TipoDeSeguimientoEnCatalogo } from '../../entities/ultimo-contacto'
import { CLAVE_DE_ALCANCE, alcanceDelListado, type ModoDelListado } from '../../entities/alcance'
import type { CampoDeLead } from '../../entities/campo'
import type { Embudo } from '../../entities/embudo'
import type { Etiqueta } from '../../entities/etiqueta'
import { esquemaDeFiltrosDeLeads, interpretarBusqueda } from '../../entities/filtros'
import { filtrosDescartados, type FiltroDescartado } from '../../entities/filtros-descartados'
import { FILTRO_TACHADOS, TOPE_DE_OCULTOS, ocultaTachados } from '../../entities/filtros-de-marcas'
import {
  MAXIMO_DE_PAGINA_DE_LEADS,
  clavesDeTabla,
  type FilaDeLead,
  type OrdenDelListado,
} from '../../entities/listado'
import { puedeEditarLead } from '../../entities/edicion'
import { puedeEditarTelefonosExtra } from '../../entities/telefonos'
import type { RecorridoAcotado } from '../../entities/candidatos'
import { condicionesDeLaPersona } from './condiciones-de-la-persona'
import { leerPaginaDeLeads } from './pagina-del-listado'
import { puedeAbrirLaPapelera, puedeEnviarLead } from '../../entities/papelera'

export type DatosDelListado = {
  esquema: EsquemaDeFiltros
  pagina: Pagina<FilaDeLead>
  // Los filtros ordenan (`?modo=ordenar`): cuántas filas de la página, las primeras, los cumplen. Nulo si filtran.
  orden: OrdenDelListado | null
  // «Ítems por página»: lo que dibuja esta página (la URL, si no la preferencia de quien mira) y los que ofrece el selector.
  porPagina: { valor: number; opciones: number[] }
  // Todo el layout: la tabla filtra los de la tabla.
  campos: CampoDeLead[]
  origenes: OrigenConEstado[]
  // Los tipos de lead (también los apagados): nombran la columna «Tipo» y son las opciones del filtro.
  tipos: TipoDeLeadEnCatalogo[]
  // Las de quien mira: nombran las de cada fila y se ofrecen en el «⋯».
  etiquetas: Etiqueta[]
  modo: ModoDelListado
  puedeVerTodos: boolean
  // El número que se busca, si lo que se escribió es uno (`30`, `#30`): explica en cada fila por qué coincide.
  numeroBuscado: number | null
  // De la URL, lo que ya no se puede filtrar (una vista vieja): se avisa y se quita.
  descartados: FiltroDescartado[]
  // Cuántos de los que cumplen los filtros (si ordenan, de todos) quedan afuera por tachados: hasta 50, nunca el total. 0 si no se ocultan.
  ocultos: ConteoAcotado
  // La búsqueda por el texto o el rango de un campo público se quedó en el tope del recorrido (4.03, 5a-9): hasta dónde llegó y el cursor para seguir; si no, nulo.
  recorrido: RecorridoAcotado | null
  // Los de esta página que quien mira puede enviar a la papelera (`leads.eliminar` con su alcance).
  eliminables: string[]
  // Quien mira puede abrir la papelera de leads (envía, o puede vaciarla).
  puedeAbrirPapelera: boolean
  // `leads.editar`: con el lead en la cartera, anotar, agendar y «Editar lead» desde el «⋯» de su fila.
  puedeAnotar: boolean
  // `leads.telefonos_extra.editar`: con el lead en la cartera, «Editar teléfonos» (sin `leads.editar`) y los extras del panel de edición.
  puedeEditarTelefonos: boolean
  // `leads.configurar`: «Cambiar el máximo» en los teléfonos del panel de edición.
  puedeConfigurarLeads: boolean
  // Los tipos de seguimiento (también los apagados) y el instante en que se leyó la página: dicen «hace 3 días» en cada fila.
  tiposDeSeguimiento: TipoDeSeguimientoEnCatalogo[]
  ahora: string
  // Los embudos de quien mira con sus etapas en orden: dibujan la pista de etapas de cada tarjeta. Si no se pudieron leer, vacío: la pista
  // va como texto, sin puntos.
  embudos: Embudo[]
}

type Entrada = {
  // Los efectivos de la sesión: con «ver como» son los del rol elegido.
  permisos: Permisos
  parametros: ParametrosDeUrl
  zona: string
  // Quien mira: con `leads.eliminar` «propios» sólo envía lo que es suyo como dueño.
  usuarioId: string
  // De a cuántos eligió quien mira (`sesion.preferencias.porPagina`): siempre la de quien mira, también con «ver como».
  preferenciaDePagina: number | null
}

// Los mismos filtros, pero sólo los tachados: lo que el aviso cuenta y «Mostrarlos» suma. Si ordenan no dejan a nadie afuera: se cuentan sin ellos.
const soloTachados = (valores: ValoresDeFiltros, ordena: boolean): ValoresDeFiltros => ({
  ...valores,
  porClave: {
    ...(ordena ? {} : valores.porClave),
    [FILTRO_TACHADOS]: { tipo: 'eleccion', valor: 'solo' },
  },
})

// Todo lo que el listado de `/leads` necesita: el layout, los orígenes y las etiquetas de quien
// mira, y después, en paralelo, una página de `leads_vista` y —si se están ocultando los
// tachados— cuántos quedaron afuera con los mismos filtros. Lo que hay lo decide la RLS; «míos» se
// traduce siempre en la condición `en_cartera` y «todos» no suma nada.
const SIN_OCULTOS: ConteoAcotado = { n: 0, hayMas: false }

// De a cuántos se lee esta página: `?por=`, si no la preferencia de quien mira, nunca más que el máximo de la lista.
function tamanoDeEstaPagina(parametros: ParametrosDeUrl, preferencia: number | null): number {
  return tamanoDePagina({
    pedido: leerPorPagina(
      unParametro(parametros[CLAVE_DE_POR_PAGINA] as string | string[] | undefined),
    ),
    preferencia,
    maximo: MAXIMO_DE_PAGINA_DE_LEADS,
  })
}

// Los de la página que quien mira puede enviar a la papelera.
function idsEliminables(filas: readonly FilaDeLead[], permisos: Permisos, usuarioId: string) {
  return filas.filter((f) => puedeEnviarLead(permisos, f.duenoId, usuarioId)).map((f) => f.id)
}

// Como si el lead estuviera en la cartera: cada fila lo combina con la suya.
function permisosDelListado(permisos: Permisos) {
  return {
    puedeAbrirPapelera: puedeAbrirLaPapelera(permisos),
    puedeAnotar: puedeEditarLead(permisos, true),
    puedeEditarTelefonos: puedeEditarTelefonosExtra(permisos, true),
    puedeConfigurarLeads: puede(permisos, 'leads.configurar'),
  }
}

// Lo de la tarjeta (oportunidades abiertas, dueño, la pista de etapas y en cuántos embudos tiene una abierta): una llamada con los ids de la
// página. Si falla, la página se dibuja igual, sin eso.
async function conLoDeLaTarjeta(pagina: Pagina<FilaDeLead>): Promise<Pagina<FilaDeLead>> {
  const tarjetas = await leerTarjetasDeLaPagina(pagina.filas.map((fila) => fila.id))
  if (!tarjetas.ok) {
    return pagina
  }
  return {
    ...pagina,
    filas: pagina.filas.map((fila) => ({ ...fila, tarjeta: tarjetas.data.get(fila.id) ?? null })),
  }
}

// El layout, los catálogos y las etiquetas de quien mira: lo que arma los filtros.
async function leerLoDeLosFiltros() {
  const [layout, catalogos, etiquetas] = await Promise.all([
    leerLayoutDeLeads(),
    leerCatalogosDeLead(),
    leerEtiquetas(),
  ])
  if (!layout.ok) {
    return layout
  }
  if (!catalogos.ok) {
    return catalogos
  }
  if (!etiquetas.ok) {
    return etiquetas
  }
  return ok({ campos: layout.data, catalogos: catalogos.data, etiquetas: etiquetas.data })
}

export async function leerListadoDeLeads(entrada: Entrada): Promise<Resultado<DatosDelListado>> {
  const { permisos, parametros, zona, usuarioId, preferenciaDePagina } = entrada
  const leidos = await leerLoDeLosFiltros()
  if (!leidos.ok) {
    return leidos
  }
  const { campos, catalogos, etiquetas } = leidos.data
  const { puedeVerTodos, modo } = alcanceDelListado(
    permisos,
    unParametro(parametros[CLAVE_DE_ALCANCE] as string | string[] | undefined),
  )
  const esquema = esquemaDeFiltrosDeLeads({
    campos,
    origenes: catalogos.origenes,
    tipos: catalogos.tipos,
    verTodos: puedeVerTodos,
    etiquetas,
  })
  const valores = leerFiltros(esquema, parametros)
  const ordena = ordenaDeVerdad(esquema, valores)
  const condicionesDe = await condicionesDeLaPersona({
    campos,
    valores,
    permisos,
    zona,
    tipos: catalogos.tipos,
    soloMios: modo === 'mios',
    puedeVerTodos,
  })
  if (!condicionesDe.ok) {
    return condicionesDe
  }
  const tamano = tamanoDeEstaPagina(parametros, preferenciaDePagina)
  const [leida, ocultos, embudos] = await Promise.all([
    leerPaginaDeLeads({
      ordena,
      condicionesDe: (tramo) => condicionesDe.data(valores, tramo),
      cursor: leerCursor(unParametro(parametros[CLAVE_DE_CURSOR] as string | string[] | undefined)),
      tamano,
      clavesDeTabla: clavesDeTabla(campos),
    }),
    ocultaTachados(valores)
      ? contarLeadsHasta(condicionesDe.data(soloTachados(valores, ordena)), TOPE_DE_OCULTOS)
      : null,
    leerEmbudos(),
  ])
  if (!leida.ok) {
    return leida
  }
  const pagina = await conLoDeLaTarjeta(leida.data)
  return {
    ok: true,
    data: {
      esquema,
      pagina,
      orden: leida.data.orden,
      porPagina: { valor: tamano, opciones: tamanosHasta(MAXIMO_DE_PAGINA_DE_LEADS) },
      campos,
      origenes: catalogos.origenes,
      tipos: catalogos.tipos,
      etiquetas,
      modo,
      puedeVerTodos,
      numeroBuscado: interpretarBusqueda(valores.busqueda)?.numero ?? null,
      descartados: filtrosDescartados(campos, parametros, etiquetas),
      // Si contar falla, el listado se dibuja igual: sin el aviso.
      ocultos: ocultos?.ok ? ocultos.data : SIN_OCULTOS,
      recorrido: leida.data.recorrido,
      eliminables: idsEliminables(leida.data.filas, permisos, usuarioId),
      ...permisosDelListado(permisos),
      tiposDeSeguimiento: catalogos.tiposDeSeguimiento,
      ahora: new Date().toISOString(),
      embudos: embudos.ok ? embudos.data : [],
    },
  }
}

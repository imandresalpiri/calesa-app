// Los filtros del listado `/cotizaciones` (`docs/UX.md` › «Cotizaciones»): qué ofrece su barra y qué pide cada URL a `cotizaciones_listado()`. Puro: la página
// lee la URL con `leerFiltros()` y este archivo la vuelve un pedido. Un valor que no corresponde se descarta al leer (nunca un error).
import { z } from 'zod'
import {
  cumpleElMinimo,
  ordenaDeVerdad,
  type EsquemaDeFiltros,
  type MinimoDeBusqueda,
  type OpcionDeFiltro,
  type ValoresDeFiltros,
} from '@/shared/lib/filtros'
import {
  AVISO_DE_BUSQUEDA_CORTA,
  MINIMO_DE_BUSQUEDA_EN_UN_BLOQUE,
} from '@/shared/lib/filtros/busqueda-en-un-bloque'
import type { Cursor } from '@/shared/lib/paginacion'
import type { Permisos } from '@/shared/lib/permisos'
import type { ClaseDeCotizacion, PedidoDelListado } from './listado'
import { ETIQUETA_DE_CLASE } from '../historial-del-vehiculo'
import { origenesParaCotizar } from '../origenes-para-cotizar'
import { CLAVE_DE_BUSQUEDA_DEL_LISTADO } from '../ruta-de-la-hoja'

export const CLAVE_DE_BUSQUEDA = CLAVE_DE_BUSQUEDA_DEL_LISTADO
export const CLAVE_DE_CLASE = 'clase'
export const CLAVE_DE_CUALES = 'cuales'

// El valor que no filtra de cada elección: no se escribe en la URL ni es un chip.
const TODAS = 'todas'
const MIAS = 'mias'

// Lo que pide la búsqueda para buscar: el mismo mínimo de `_buscador_interpretar()` (3 letras o dígitos seguidos; un número, «5» o «#5», vale con menos y busca el número).
// Con menos no hay qué buscarle a un índice de trigramas: la base lo recorrería entero.
export const MINIMO_DE_BUSQUEDA_DE_COTIZACIONES: MinimoDeBusqueda = {
  letras: 3,
  numerosLibres: true,
  aviso: 'Escribe al menos 3 letras o un número',
}

// Dentro de un lead (`?lead=`) alcanzan 2: `cotizaciones_buscar()` recorre sólo las de ese lead por su índice (`_patron_de_la_ficha()`), como la lupa del
// bloque «Cotizaciones» de su ficha (`MINIMO_DE_BUSQUEDA_EN_UN_BLOQUE`). Así el bloque y «Ver todas en Cotizaciones» encuentran lo mismo.
export const MINIMO_DE_BUSQUEDA_EN_UN_LEAD: MinimoDeBusqueda = {
  letras: MINIMO_DE_BUSQUEDA_EN_UN_BLOQUE,
  numerosLibres: true,
  aviso: AVISO_DE_BUSQUEDA_CORTA,
}

// El mínimo de la búsqueda según `?lead=` tal como llegó: con un guid, el de dentro de un lead.
export function minimoDelListado(lead: string | null | undefined): MinimoDeBusqueda {
  return z.guid().safeParse(lead).success
    ? MINIMO_DE_BUSQUEDA_EN_UN_LEAD
    : MINIMO_DE_BUSQUEDA_DE_COTIZACIONES
}

// Qué encuentra la búsqueda, para su etiqueta, su marcador y su vacío: dentro de un lead, la ruta del lead de `cotizaciones_buscar()` no busca cliente ni autor.
export function queBuscaElListado(lead: string | null | undefined): string {
  return z.guid().safeParse(lead).success
    ? 'número, título o vehículo'
    : 'número, título, cliente, vehículo o autor'
}

// El origen no es un filtro del esquema: se elige con las pestañas de arriba (como en `/vehiculos`), no entra al panel ni es un chip, y «Limpiar» no lo quita. Sigue siendo
// `?origen=`; las vistas guardadas lo suman aparte.
export function origenDelListado(
  texto: string | undefined,
  visibles: readonly { id: string }[],
): string | undefined {
  return visibles.find((origen) => origen.id === texto)?.id
}

// «Clase» y «Cuáles» siempre; con «Ordenar» ponen primero a las que cumplen (`?modo=ordenar`). `lead`: el `?lead=` tal como llegó (su mínimo de búsqueda).
export function esquemaDelListado(opciones: { lead?: string | undefined } = {}): EsquemaDeFiltros {
  const clases: OpcionDeFiltro[] = [
    { valor: TODAS, etiqueta: 'Todas' },
    { valor: 'preventa', etiqueta: ETIQUETA_DE_CLASE.preventa },
    { valor: 'final', etiqueta: ETIQUETA_DE_CLASE.final },
  ]
  const busca = queBuscaElListado(opciones.lead)
  return {
    ordenable: true,
    busqueda: {
      clave: CLAVE_DE_BUSQUEDA,
      etiqueta: `Buscar por ${busca}`,
      marcador: busca.charAt(0).toUpperCase() + busca.slice(1),
      minimo: minimoDelListado(opciones.lead),
    },
    filtros: [
      {
        tipo: 'eleccion',
        clave: CLAVE_DE_CLASE,
        etiqueta: 'Clase',
        porDefecto: TODAS,
        opciones: clases,
      },
      {
        tipo: 'eleccion',
        clave: CLAVE_DE_CUALES,
        etiqueta: 'Cuáles',
        ayuda: 'Mías: las que creaste tú.',
        porDefecto: TODAS,
        opciones: [
          { valor: TODAS, etiqueta: 'Todas' },
          { valor: MIAS, etiqueta: 'Mías' },
        ],
      },
    ],
  }
}

function eleccion(valores: ValoresDeFiltros, clave: string): string | null {
  const valor = valores.porClave[clave]
  return valor?.tipo === 'eleccion' ? valor.valor : null
}

// Lo que pide la URL, ya leída con el esquema: el texto (sólo si alcanza el mínimo), el origen el que ya se validó, la clase una de las dos y «Mías» la única que no es el valor por defecto.
// `ordena`, sólo con «Ordenar» y un filtro puesto.
export function pedidoDelListado(
  valores: ValoresDeFiltros,
  // `vehiculo` y `lead` son el texto de `?vehiculo=` y `?lead=` tal como llegó: sólo vale un guid. No son filtros del esquema (ni chip, ni los borra «Limpiar»).
  resto: {
    cursor: Cursor | null
    tamano: number
    // Ya validado con `origenDelListado()`.
    origen?: string | undefined
    vehiculo?: string | undefined
    lead?: string | undefined
  },
): PedidoDelListado {
  const origenId = resto.origen ?? null
  const clase = eleccion(valores, CLAVE_DE_CLASE)
  const vehiculo = z.guid().safeParse(resto.vehiculo)
  const lead = z.guid().safeParse(resto.lead)
  const texto = valores.busqueda.trim()
  return {
    ...(cumpleElMinimo(texto, minimoDelListado(resto.lead)) ? { texto } : {}),
    ...(origenId === null ? {} : { origenId }),
    ...(clase === 'preventa' || clase === 'final'
      ? { clase: clase satisfies ClaseDeCotizacion }
      : {}),
    ...(eleccion(valores, CLAVE_DE_CUALES) === MIAS ? { mias: true } : {}),
    ...(ordenaDeVerdad(esquemaDelListado({ lead: resto.lead }), valores) ? { ordena: true } : {}),
    ...(vehiculo.success ? { vehiculoId: vehiculo.data } : {}),
    ...(lead.success ? { leadId: lead.data } : {}),
    cursor: resto.cursor,
    tamano: resto.tamano,
  }
}

// El origen de «Nueva cotización»: el del filtro si ahí se cotiza (activo, con `crear` y `ver`); si no, el primero donde sí. Nulo si en ninguno: el botón no está.
export function origenParaNueva<O extends { id: string; activo: boolean }>(
  permisos: Permisos,
  origenes: readonly O[],
  elegido: string | undefined,
): string | null {
  const donde = origenesParaCotizar(permisos, origenes)
  return donde.find((origen) => origen.id === elegido)?.id ?? donde[0]?.id ?? null
}

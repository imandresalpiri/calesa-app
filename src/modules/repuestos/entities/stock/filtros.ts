// Los filtros de la vista «Stock» de `/repuestos` (T931): arriba, el buscador y dos elecciones en la URL, «Dónde está» (la fase del ítem) y «Antigüedad» («Más de 30 días»).
// Puro. Esos dos los acota la base (`repuestos_stock_listar(p_fase, p_antes_de)`: la página sigue siendo por cursor); la búsqueda no: se hace sobre la página cargada y la
// línea del filtro lo dice.
import { z } from 'zod'
import {
  cumpleElMinimo,
  type EsquemaDeFiltros,
  type MinimoDeBusqueda,
  type OpcionDeFiltro,
  type ValoresDeFiltros,
} from '@/shared/lib/filtros'
import type { FilaDeStock } from './listado'
import { vehiculoDelStock } from './vista'

export const CLAVE_DE_BUSQUEDA_DEL_STOCK = 'q'
export const CLAVE_DE_FASE_DEL_STOCK = 'fase'
export const CLAVE_DE_ANTIGUEDAD_DEL_STOCK = 'antiguedad'

/** Cuántas fases admite el flujo de repuestos en la lista de «Dónde está»: es configuración, no volumen (como en la Cadena). */
export const TOPE_DE_FASES_DEL_STOCK = 30

export const TODAS_LAS_FASES = 'todas'
export const CUALQUIER_ANTIGUEDAD = 'cualquiera'
export const MAS_DE_30_DIAS = 'mas-de-30'
/** «Más de 30 días» en stock. */
export const DIAS_DE_LO_VIEJO = 30

export const MINIMO_DE_BUSQUEDA_DEL_STOCK: MinimoDeBusqueda = {
  letras: 3,
  numerosLibres: false,
  aviso: 'Escribe al menos 3 letras o números para buscar.',
}

export type FaseDelStock = { id: string; nombre: string; color: string }

/** El esquema de la vista: las fases del flujo son las opciones de «Dónde está». */
export function esquemaDelStock(fases: readonly FaseDelStock[]): EsquemaDeFiltros {
  const deLasFases: OpcionDeFiltro[] = fases.map((f) => ({
    valor: f.id,
    etiqueta: f.nombre,
    color: f.color,
  }))
  return {
    busqueda: {
      clave: CLAVE_DE_BUSQUEDA_DEL_STOCK,
      etiqueta: 'Buscar en esta página por repuesto, vehículo, VIN, cliente u observación',
      marcador: 'Repuesto, VIN o cliente',
      minimo: MINIMO_DE_BUSQUEDA_DEL_STOCK,
    },
    filtros: [
      {
        tipo: 'eleccion',
        clave: CLAVE_DE_FASE_DEL_STOCK,
        etiqueta: 'Dónde está',
        porDefecto: TODAS_LAS_FASES,
        opciones: [{ valor: TODAS_LAS_FASES, etiqueta: 'Todos', noOrdena: true }, ...deLasFases],
      },
      {
        tipo: 'eleccion',
        clave: CLAVE_DE_ANTIGUEDAD_DEL_STOCK,
        etiqueta: 'Antigüedad',
        porDefecto: CUALQUIER_ANTIGUEDAD,
        opciones: [
          { valor: CUALQUIER_ANTIGUEDAD, etiqueta: 'Cualquiera', noOrdena: true },
          { valor: MAS_DE_30_DIAS, etiqueta: 'Más de 30 días' },
        ],
      },
    ],
  }
}

/** Lo que pide la página a la base. */
export type PedidoDelStock = { fase: string | null; antesDe: string | null }

const MS_POR_DIA = 86_400_000

/** Los filtros de la URL como los entiende `repuestos_stock_listar`: una fase que no es de este flujo no filtra; «Más de 30 días» es antes de hoy menos 30 días. */
export function pedidoDelStock(
  valores: ValoresDeFiltros,
  fases: readonly FaseDelStock[],
  ahora: Date,
): PedidoDelStock {
  const fase = valores.porClave[CLAVE_DE_FASE_DEL_STOCK]
  const antiguedad = valores.porClave[CLAVE_DE_ANTIGUEDAD_DEL_STOCK]
  const faseId = fase?.tipo === 'eleccion' ? fase.valor : null
  return {
    fase:
      faseId !== null && z.guid().safeParse(faseId).success && fases.some((f) => f.id === faseId)
        ? faseId
        : null,
    antesDe:
      antiguedad?.tipo === 'eleccion' && antiguedad.valor === MAS_DE_30_DIAS
        ? new Date(ahora.getTime() - DIAS_DE_LO_VIEJO * MS_POR_DIA).toISOString()
        : null,
  }
}

/** ¿Hay un filtro de la base puesto? (La búsqueda no cuenta: no pasa por la base.) */
export function stockFiltrado(pedido: PedidoDelStock): boolean {
  return pedido.fase !== null || pedido.antesDe !== null
}

const sinAcentos = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Lo que busca el texto sobre una fila: repuesto, tipo y condición, vehículo, VIN, cliente y observaciones. */
function textoDeLaFila(fila: FilaDeStock): string {
  return sinAcentos(
    [
      fila.descripcion,
      fila.tipoPieza,
      fila.condicion,
      vehiculoDelStock(fila),
      fila.vehiculoVin,
      fila.clienteNombre,
      fila.notas,
    ]
      .filter((t): t is string => t !== null && t !== '')
      .join(' · '),
  )
}

/** La búsqueda sobre la página cargada: con menos de 3 letras no filtra. */
export function buscarEnLaPagina(filas: readonly FilaDeStock[], texto: string): FilaDeStock[] {
  const buscado = texto.trim()
  if (!cumpleElMinimo(buscado, MINIMO_DE_BUSQUEDA_DEL_STOCK)) return [...filas]
  const palabras = sinAcentos(buscado).split(/\s+/).filter(Boolean)
  return filas.filter((fila) => {
    const texto = textoDeLaFila(fila)
    return palabras.every((p) => texto.includes(p))
  })
}

/** ¿La búsqueda escrita alcanza para filtrar? */
export function buscaEnLaPagina(texto: string): boolean {
  return cumpleElMinimo(texto.trim(), MINIMO_DE_BUSQUEDA_DEL_STOCK)
}

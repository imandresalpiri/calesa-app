import type { CatalogosDeLaHoja, ClaveDeCatalogoDeLaHoja } from './hoja'
import { validarItemNuevo, type EntradaDeItemNuevo, type ItemNuevoValidado } from './nuevo'

// El formulario de «Agregar ítem» (`?panel=nuevo-item`): la descripción, la cantidad y lo que hace falta para seguir el pedido (tipo de pieza, condición, vía, taller, bodega, fecha de pedido,
// N.º de orden y tracking, todos opcionales); el resto se completa en el panel del ítem. Puro: qué campos hay, qué se conserva al seguir con el siguiente de la tanda y cómo lo escrito se vuelve
// lo que valida `validarItemNuevo`.

/** Lo tecleado, tal cual: texto en todo (una elección sin hacer es `''`). */
export type EntradaDelAlta = {
  descripcion: string
  cantidad: string
  tipoPiezaId: string
  condicionId: string
  modoTransporteId: string
  tallerId: string
  bodegaId: string
  // `AAAA-MM-DD` o vacío.
  pedidoEl: string
  numeroDeOrden: string
  tracking: string
}

export const CANTIDAD_POR_DEFECTO = '1'

export const ENTRADA_VACIA: EntradaDelAlta = {
  descripcion: '',
  cantidad: CANTIDAD_POR_DEFECTO,
  tipoPiezaId: '',
  condicionId: '',
  modoTransporteId: '',
  tallerId: '',
  bodegaId: '',
  pedidoEl: '',
  numeroDeOrden: '',
  tracking: '',
}

type CampoDeCatalogo = 'tipoPiezaId' | 'condicionId' | 'modoTransporteId' | 'tallerId' | 'bodegaId'

/** Los campos de elección del alta, en su orden. `columna` es la de la hoja (con ella llega el rechazo de la base). Texto de interfaz, no regla: ningún valor de catálogo se nombra. */
export const CAMPOS_DE_CATALOGO_DEL_ALTA: readonly {
  catalogo: ClaveDeCatalogoDeLaHoja
  campo: CampoDeCatalogo
  columna: string
  etiqueta: string
}[] = [
  {
    catalogo: 'tipo_pieza',
    campo: 'tipoPiezaId',
    columna: 'tipo_pieza_id',
    etiqueta: 'Tipo de pieza',
  },
  { catalogo: 'condicion', campo: 'condicionId', columna: 'condicion_id', etiqueta: 'Condición' },
  {
    catalogo: 'modo_transporte',
    campo: 'modoTransporteId',
    columna: 'modo_transporte_id',
    etiqueta: 'Vía de transporte',
  },
  { catalogo: 'taller', campo: 'tallerId', columna: 'taller_id', etiqueta: 'Taller' },
  { catalogo: 'bodega', campo: 'bodegaId', columna: 'bodega_id', etiqueta: 'Bodega' },
]

/** Los campos de texto del alta que no son de catálogo, con la columna de la hoja a la que llega su rechazo. */
const TEXTOS_DEL_ALTA = [
  { campo: 'pedidoEl', columna: 'pedido_el' },
  { campo: 'numeroDeOrden', columna: 'numero_de_orden' },
  { campo: 'tracking', columna: 'tracking' },
] as const

/** El campo del formulario al que pertenece una columna de la hoja (la clave del rechazo); nulo si el alta no la tiene. */
export function campoDeLaColumna(columna: string): keyof EntradaDelAlta | null {
  if (columna === 'descripcion' || columna === 'cantidad') return columna
  const texto = TEXTOS_DEL_ALTA.find((t) => t.columna === columna)
  if (texto !== undefined) return texto.campo
  return CAMPOS_DE_CATALOGO_DEL_ALTA.find((c) => c.columna === columna)?.campo ?? null
}

/** Lo que se ofrece en cada elección: sólo valores activos (la base no deja crear un ítem con uno desactivado). Sin ninguno, el campo no se muestra. */
export function opcionesDelAlta(
  catalogos: CatalogosDeLaHoja,
  catalogo: ClaveDeCatalogoDeLaHoja,
): { valor: string; etiqueta: string }[] {
  return catalogos[catalogo].valores
    .filter((v) => v.activo)
    .map((v) => ({ valor: v.id, etiqueta: v.nombre }))
}

/** Tras agregar y seguir: la descripción, la cantidad y el tracking (propio de cada pieza) vuelven a vacío y lo que suele repetirse en un pedido (tipo, condición, vía, taller, bodega, fecha de pedido y N.º de orden) queda como estaba. */
export function entradaParaSeguir(entrada: EntradaDelAlta): EntradaDelAlta {
  return {
    ...ENTRADA_VACIA,
    tipoPiezaId: entrada.tipoPiezaId,
    condicionId: entrada.condicionId,
    modoTransporteId: entrada.modoTransporteId,
    tallerId: entrada.tallerId,
    bodegaId: entrada.bodegaId,
    pedidoEl: entrada.pedidoEl,
    numeroDeOrden: entrada.numeroDeOrden,
  }
}

/** Hay algo escrito que cerrar perdería: la descripción, una cantidad cambiada o un tracking. Lo elegido en las listas, la fecha y el N.º de orden no cuentan (es lo que se conserva entre ítems). */
export function hayAlgoEscrito(entrada: EntradaDelAlta): boolean {
  return (
    entrada.descripcion.trim() !== '' ||
    entrada.cantidad.trim() !== CANTIDAD_POR_DEFECTO ||
    entrada.tracking.trim() !== ''
  )
}

const ENTERO = /^\d+$/

/** Lo escrito como lo entiende `validarItemNuevo`: una cantidad vacía es la de por defecto (sin mandar); una que no es un entero llega como `NaN` y la regla de la cantidad la rechaza. Una elección vacía no se manda. */
export function entradaDeItemNuevo(entrada: EntradaDelAlta): EntradaDeItemNuevo {
  const cantidad = entrada.cantidad.trim()
  return {
    descripcion: entrada.descripcion,
    cantidad: cantidad === '' ? undefined : ENTERO.test(cantidad) ? Number(cantidad) : Number.NaN,
    tipoPiezaId: entrada.tipoPiezaId || undefined,
    condicionId: entrada.condicionId || undefined,
    modoTransporteId: entrada.modoTransporteId || undefined,
    tallerId: entrada.tallerId || undefined,
    bodegaId: entrada.bodegaId || undefined,
    pedidoEl: entrada.pedidoEl || undefined,
    numeroDeOrden: entrada.numeroDeOrden.trim() || undefined,
    tracking: entrada.tracking.trim() || undefined,
  }
}

/** Lo escrito, validado con las reglas de las celdas; el primer campo que no pasa se dice junto a su columna. */
export function validarEntradaDelAlta(entrada: EntradaDelAlta): ItemNuevoValidado {
  return validarItemNuevo(entradaDeItemNuevo(entrada))
}

/** Cuántos nombres se muestran de la tanda. */
export const NOMBRES_DE_LA_TANDA = 5

/** «3 agregados en esta tanda»; sin ninguno, lo que espera. */
export function textoDeLaTanda(cuantos: number): string {
  if (cuantos === 0) return 'Todavía no agregas ítems en esta tanda.'
  return `${String(cuantos)} ${cuantos === 1 ? 'agregado' : 'agregados'} en esta tanda`
}

/** Los nombres de los últimos agregados de la tanda (los más recientes primero, hasta 5). */
export function nombresDeLaTanda(descripciones: readonly string[]): string[] {
  return descripciones.slice(-NOMBRES_DE_LA_TANDA).reverse()
}

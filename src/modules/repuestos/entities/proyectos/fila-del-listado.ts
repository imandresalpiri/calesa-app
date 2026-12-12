// Lo que la lista de proyectos dice de cada uno para reconocerlo de un vistazo: su cliente, cómo van sus repuestos por fase, cuándo vence su AP y si lleva días quieto. Puro: sale de la
// fila que ya trae `repuestos_proyectos_listar()`; las fechas se cuentan contra el instante que da la pantalla (nunca un reloj por fila).
import { ZONA_POR_DEFECTO, diaEnZona, diasDeCalendario, fechaRelativa } from '@/shared/lib/fechas'
import type { FilaDeProyecto, ItemsEnLaFase } from './listado'

export const TEXTO_DE_CLIENTE_QUE_NO_SE_VE = 'Cliente que no puedes ver'
export const TEXTO_DE_SIN_CLIENTE = 'Sin cliente'
export const TEXTO_DE_SIN_REPUESTOS = 'Sin repuestos todavía'

/** Desde cuántos días un proyecto abierto con repuestos pendientes se marca «quieto». */
export const DIAS_PARA_ESTAR_QUIETO = 14
/** Hasta cuántos días antes de vencer el AP se avisa en ámbar. */
export const DIAS_DE_AVISO_DEL_AP = 30
/** Una fase con más ítems que esto se escribe «9+»: ningún conteo mostrado es un total exacto. */
export const TOPE_DE_ITEMS_POR_FASE = 9

type Contexto = { ahora: Date; zona?: string }

/** El nombre del cliente tal como se dibuja: el del lead o el escrito; «Cliente que no puedes ver» si es un lead que no se ve; «Sin cliente» si no hay. */
export function clienteDeLaFila(fila: Pick<FilaDeProyecto, 'clienteNombre' | 'clienteOculto'>): {
  texto: string
  hay: boolean
} {
  if (fila.clienteOculto) {
    return { texto: TEXTO_DE_CLIENTE_QUE_NO_SE_VE, hay: false }
  }
  const nombre = fila.clienteNombre?.trim()
  return nombre ? { texto: nombre, hay: true } : { texto: TEXTO_DE_SIN_CLIENTE, hay: false }
}

/** «9+» a partir del tope; el resto, el número. */
export function itemsDeUnaFase(items: number): string {
  return items > TOPE_DE_ITEMS_POR_FASE ? `${String(TOPE_DE_ITEMS_POR_FASE)}+` : String(items)
}

// El nombre de una fase en una frase: en minúscula, y los ítems sin fase («Sin fase»).
function nombreDeLaFase(fase: ItemsEnLaFase): string {
  return (fase.nombre ?? 'sin fase').toLocaleLowerCase('es')
}

/** «3 en tránsito · 2 comprando · 5 entregados»: una parte por fase con ítems, en el orden del flujo; «Sin repuestos todavía» si no hay ninguno. */
export function resumenDeFases(fases: readonly ItemsEnLaFase[]): string {
  const conItems = fases.filter((fase) => fase.items > 0)
  if (conItems.length === 0) {
    return TEXTO_DE_SIN_REPUESTOS
  }
  return conItems.map((fase) => `${itemsDeUnaFase(fase.items)} ${nombreDeLaFase(fase)}`).join(' · ')
}

export type SegmentoDeFase = { clave: string; color: string | null; items: number }

/** Un tramo de la barra por fase con ítems, tan ancho como sus ítems, del color de su fase (sin color, el neutro). */
export function segmentosDeFases(fases: readonly ItemsEnLaFase[]): SegmentoDeFase[] {
  return fases
    .filter((fase) => fase.items > 0)
    .map((fase, indice) => ({
      clave: fase.faseId ?? `sin-fase-${String(indice)}`,
      color: fase.color,
      items: fase.items,
    }))
}

export type TonoDelAviso = 'normal' | 'pronto' | 'vencido'
export type AvisoDelAp = { texto: string; tono: TonoDelAviso }

// Días de calendario que faltan para un día `AAAA-MM-DD` (negativos si ya pasó), contra hoy en la zona de la empresa.
function diasHasta(dia: string, { ahora, zona = ZONA_POR_DEFECTO }: Contexto): number {
  const hoy = diaEnZona(ahora.toISOString(), { zona })
  return Math.round((Date.parse(dia) - Date.parse(hoy)) / 86_400_000)
}

function enDias(dias: number): string {
  return dias === 1 ? '1 día' : `${String(dias)} días`
}

/** «AP vence en 12 días»: ámbar con 30 días o menos, rojo si ya venció; siempre con texto. Sin AP, nulo (no se dibuja). Un proyecto cerrado no avisa: el tono es el normal. */
export function avisoDelAp(
  fila: Pick<FilaDeProyecto, 'apVenceEl' | 'cerradoEn'>,
  contexto: Contexto,
): AvisoDelAp | null {
  if (fila.apVenceEl === null) {
    return null
  }
  const dias = diasHasta(fila.apVenceEl, contexto)
  const cerrado = fila.cerradoEn !== null
  if (dias < 0) {
    const texto = dias === -1 ? 'AP venció ayer' : `AP venció hace ${enDias(-dias)}`
    return { texto, tono: cerrado ? 'normal' : 'vencido' }
  }
  const texto =
    dias === 0 ? 'AP vence hoy' : dias === 1 ? 'AP vence mañana' : `AP vence en ${enDias(dias)}`
  return { texto, tono: !cerrado && dias <= DIAS_DE_AVISO_DEL_AP ? 'pronto' : 'normal' }
}

/** «Último movimiento hace 3 días» (o la fecha, pasada una semana). */
export function textoDelUltimoMovimiento(
  fila: Pick<FilaDeProyecto, 'ultimaActividad'>,
  { ahora, zona = ZONA_POR_DEFECTO }: Contexto,
): string {
  return `Último movimiento ${fechaRelativa(fila.ultimaActividad, { ahora, zona })}`
}

/** Los días sin movimiento de un proyecto abierto con repuestos por llegar, si pasan de `DIAS_PARA_ESTAR_QUIETO`; si no, nulo. */
export function diasQuieto(
  fila: Pick<FilaDeProyecto, 'cerradoEn' | 'pendientes' | 'ultimaActividad'>,
  { ahora, zona = ZONA_POR_DEFECTO }: Contexto,
): number | null {
  if (fila.cerradoEn !== null || fila.pendientes <= 0) {
    return null
  }
  const dias = diasDeCalendario(new Date(fila.ultimaActividad), ahora, zona)
  return dias >= DIAS_PARA_ESTAR_QUIETO ? dias : null
}

export const ETIQUETA_DE_QUIETO = 'Quieto'

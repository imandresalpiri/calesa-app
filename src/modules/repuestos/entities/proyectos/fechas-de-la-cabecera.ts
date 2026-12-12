// Las dos fechas que la cabecera de `/repuestos/[id]` dice del vehículo: cuándo llega (o llegó) y hasta cuándo vale el AP del proyecto. Puro: los textos y el tono, nunca sólo
// color (la señal va escrita: «vence en 12 días», «vencido»). Las fechas son días del calendario (`AAAA-MM-DD`); «hoy» lo pone quien llama, en la zona de la empresa.
import { formatearFecha, formatearFechaCompleta } from '@/shared/lib/fechas'

/** El arribo o, si todavía no llegó, la ETA (`estimada`). */
export type LlegadaParaLaCabecera = { fecha: string; estimada: boolean }

export const LLEGADA_SIN_FECHA = 'Llegada sin fecha'
export const SIN_VENCIMIENTO_AP = 'Sin vencimiento AP'
/** A cuántos días o menos del vencimiento se avisa en ámbar. */
export const DIAS_DE_AVISO_DEL_AP = 30

/** «Llegó el 8 abr 2026», «Llega ~10 jun 2026» (estimada) o «Llegada sin fecha». */
export function textoDeLaLlegada(llegada: LlegadaParaLaCabecera | null): {
  texto: string
  completo: string | null
} {
  if (llegada === null) {
    return { texto: LLEGADA_SIN_FECHA, completo: null }
  }
  const corta = formatearFecha(llegada.fecha)
  return {
    texto: llegada.estimada ? `Llega ~${corta}` : `Llegó el ${corta}`,
    completo: `${llegada.estimada ? 'Llegada estimada' : 'Llegó'}: ${formatearFechaCompleta(llegada.fecha)}`,
  }
}

export type TonoDelVencimientoAp = 'sin_fecha' | 'vigente' | 'por_vencer' | 'vencido'

export type VencimientoApDicho = {
  tono: TonoDelVencimientoAp
  texto: string
  completo: string | null
}

const MS_POR_DIA = 86_400_000

/** Días de calendario de `hoy` a `dia`, ambos `AAAA-MM-DD`: negativo si ya pasó. */
export function diasHasta(dia: string, hoy: string): number {
  return Math.round((Date.parse(dia) - Date.parse(hoy)) / MS_POR_DIA)
}

function enDias(dias: number): string {
  if (dias === 0) return 'hoy'
  return dias === 1 ? 'mañana' : `en ${String(dias)} días`
}

/**
 * «AP vence el 16 dic 2026»; a 30 días o menos «AP vence en 12 días» (ámbar; en el celular no cabe más), «AP vence hoy» o «AP vence mañana»; pasado, «AP vencido · 16 dic 2026» (rojo);
 * sin fecha, «Sin vencimiento AP». `completo` (la fecha entera) va al `title`.
 */
export function vencimientoApDicho(apVenceEl: string | null, hoy: string): VencimientoApDicho {
  if (apVenceEl === null) {
    return { tono: 'sin_fecha', texto: SIN_VENCIMIENTO_AP, completo: null }
  }
  const corta = formatearFecha(apVenceEl)
  const completo = formatearFechaCompleta(apVenceEl)
  const dias = diasHasta(apVenceEl, hoy)
  if (dias < 0) {
    return { tono: 'vencido', texto: `AP vencido · ${corta}`, completo }
  }
  if (dias <= DIAS_DE_AVISO_DEL_AP) {
    return { tono: 'por_vencer', texto: `AP vence ${enDias(dias)}`, completo }
  }
  return { tono: 'vigente', texto: `AP vence el ${corta}`, completo }
}

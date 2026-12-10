import { diaEnZona, fechaRelativa, formatearFecha, formatearFechaHora } from '@/shared/lib/fechas'
import { diasEnLaFase } from '../nucleo/dias-en-la-fase'
import { textoDeSituacion } from '../nucleo/situacion'
import { detalleDeTrabado } from './bandeja'
import type { FilaDeLaBandeja } from './grupo-leido'

// Qué pasa en cada fila de la bandeja del día (lo que ofrece, en `features/alertas/accion-de-la-fila.ts`): una línea corta con el dato del grupo («BL · subido hace 2 h») y la misma frase con la
// fecha completa para el `title`. Los textos de vencimiento, ETA y zarpe son de esta área (`alertas` no importa `documentos`). Puro: ninguna lectura.

export type DetalleDeLaFila = { texto: string; completo: string }

const ESTE_DIA = 'este día'
const MS_POR_DIA = 86_400_000

function dia(texto: string, zona: string): string {
  return formatearFecha(texto, { zona }) || ESTE_DIA
}

function unidos(partes: ReadonlyArray<string | null | undefined>): string {
  return partes.filter((p) => p !== null && p !== undefined && p !== '').join(' · ')
}

// Lo lejano llega como fecha («9 dic 2026»): en una frase va «el 9 dic 2026».
function conArticulo(relativa: string): string {
  return /^\d/.test(relativa) ? `el ${relativa}` : relativa
}

// «hace 5 min», «hace 2 h»; de un día para atrás, «ayer», «hace 3 días» o «el 9 dic 2026».
function hace(iso: string, ahora: Date, zona: string): string {
  const segundos = Math.floor((ahora.getTime() - Date.parse(iso)) / 1000)
  if (Number.isNaN(segundos)) return ESTE_DIA
  if (segundos < 60) return 'hace un momento'
  if (segundos < 3600) return `hace ${Math.floor(segundos / 60)} min`
  if (segundos < 86_400) return `hace ${Math.floor(segundos / 3600)} h`
  return conArticulo(fechaRelativa(iso, { zona, ahora }))
}

// «Vence hoy», «Vence mañana», «Vence en 3 días»: los días de calendario de la empresa hasta una fecha sin hora.
function vence(venceEl: string, ahora: Date, zona: string): string {
  const hoy = diaEnZona(ahora.toISOString(), { zona })
  const dias = Math.round((Date.parse(venceEl) - Date.parse(hoy)) / MS_POR_DIA)
  if (Number.isNaN(dias)) return 'Vence'
  if (dias < 0) return 'Venció'
  if (dias === 0) return 'Vence hoy'
  return dias === 1 ? 'Vence mañana' : `Vence en ${dias} días`
}

type DeFase = Extract<FilaDeLaBandeja, { grupo: 'demorados' | 'trabados' }>

// «Demorado 5 días en Aduana» (si la subasta manda, además «Sin resolver») o lo que le falta a un trabado.
function detalleDeLaFase(fila: DeFase, ahora: Date, zona: string): DetalleDeLaFila {
  const desde =
    fila.faseDesde === null ? null : `en «${fila.fase}» desde el ${dia(fila.faseDesde, zona)}`
  if (fila.grupo === 'trabados') {
    const texto = detalleDeTrabado(fila)
    return { texto, completo: unidos([texto, desde]) }
  }
  const dias = diasEnLaFase(fila.faseDesde, ahora)
  const cuanto = dias === null || dias === 0 ? '' : ` ${dias} ${dias === 1 ? 'día' : 'días'}`
  const texto = unidos([`Demorado${cuanto} en ${fila.fase}`, textoDeSituacion(fila.situacion)])
  return { texto, completo: unidos([texto, desde]) }
}

type DeTransporte = Extract<FilaDeLaBandeja, { grupo: 'llegadas' | 'salidas' }>

function detalleDelTransporte(fila: DeTransporte, ahora: Date, zona: string): DetalleDeLaFila {
  const fase = fila.fase ? `en ${fila.fase}` : 'sin fase'
  const contenedor = fila.contenedor ? `contenedor ${fila.contenedor}` : null
  if (fila.grupo === 'llegadas') {
    const cuando = conArticulo(fechaRelativa(fila.etaEl, { zona, ahora }))
    return {
      texto: unidos([`ETA ${cuando}`, fase, contenedor]),
      completo: unidos([`ETA el ${dia(fila.etaEl, zona)}`, fase, contenedor]),
    }
  }
  const booking = fila.booking ? `booking ${fila.booking}` : null
  return {
    texto: unidos(['Zarpa hoy', fase, booking, contenedor]),
    completo: unidos([`Zarpa el ${dia(fila.zarpeEl, zona)}`, fase, booking, contenedor]),
  }
}

/** La línea bajo el nombre (qué pasa, según el grupo) y la frase con la fecha completa. */
export function detalleDeLaFila(fila: FilaDeLaBandeja, ahora: Date, zona: string): DetalleDeLaFila {
  switch (fila.grupo) {
    case 'demorados':
    case 'trabados':
      return detalleDeLaFase(fila, ahora, zona)
    case 'llegadas':
    case 'salidas':
      return detalleDelTransporte(fila, ahora, zona)
    case 'por_aprobar':
      return {
        texto: unidos([fila.tipo, `subido ${hace(fila.creadoEn, ahora, zona)}`]),
        completo: unidos([
          fila.tipo,
          `subido el ${formatearFechaHora(fila.creadoEn, { zona }) || ESTE_DIA}`,
        ]),
      }
    case 'por_vencer':
      // El botón dice «Renovar» en los dos casos: cuando lo que toca es pedirlo, se lee en la fila.
      return {
        texto: unidos([
          `${vence(fila.venceEl, ahora, zona)}: ${fila.tipo}`,
          fila.modo === 'solicitar' ? 'pide uno nuevo' : null,
        ]),
        completo: unidos([
          `${fila.tipo} vence el ${dia(fila.venceEl, zona)}`,
          fila.modo === 'renovar' ? 'sube el nuevo para renovarlo' : 'pide uno nuevo',
        ]),
      }
    case 'sin_resolver':
      return {
        texto: `Subasta sin resolver desde ${hace(fila.creadoEn, ahora, zona)}`,
        completo: `Subasta sin resolver desde el ${dia(fila.creadoEn, zona)}`,
      }
  }
}

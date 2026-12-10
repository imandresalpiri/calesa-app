import { enviarAccion } from '@/shared/lib/enviar-accion'
import { MENSAJE_SIN_CONEXION, MENSAJE_SIN_RESPUESTA, type ErrorApp } from '@/shared/lib/errores'
import { avisarExito } from '@/shared/ui/toasts'
import { avisoDeQuitada } from '../../../entities/final/efectos'
import type { FinalQuitada } from '../../../entities/final/quitar'
import { quitarFinal } from '../actions/quitar-final'

// Quitar la final desde su diálogo. Como marcar (`marcar-la-final.ts`): cuando entra, la página se vuelve a dibujar y el diálogo de la guardada se desmonta, así que cierra la URL,
// avisa lo que hizo la base y recién vuelve.

export type FalloDeQuitar = { error: ErrorApp; recargar: boolean }

const NO_SE_QUITO = 'No se pudo quitar la final.'
const NO_SABEMOS = 'No sabemos si se quitó: recarga para verlo.'
const SIN_LLEGAR = new Set([MENSAJE_SIN_CONEXION, MENSAJE_SIN_RESPUESTA])

function falloDe(error: ErrorApp, sinRed: boolean): FalloDeQuitar {
  if (error.codigo === 'conflicto' || error.causa === 'no_es_final') {
    return { error, recargar: true }
  }
  if (error.codigo === 'inesperado' && !sinRed && !SIN_LLEGAR.has(error.mensaje)) {
    return { error: { codigo: 'inesperado', mensaje: NO_SABEMOS }, recargar: true }
  }
  return { error, recargar: false }
}

// Devuelve nulo si entró (ya cerró la URL y avisó), o lo que hay que decir adentro.
export async function quitarLaFinal(pedido: {
  id: string
  numero: number
  actualizadoEn: string
  motivo: string
  cerrar: () => void
  verLaPapelera: () => void
}): Promise<FalloDeQuitar | null> {
  const resultado = await enviarAccion<FinalQuitada>(
    quitarFinal({
      id: pedido.id,
      actualizadoEnEsperado: pedido.actualizadoEn,
      motivo: pedido.motivo,
    }),
    NO_SE_QUITO,
  )
  if (!resultado.ok) {
    return falloDe(resultado.error, 'sinRed' in resultado)
  }
  pedido.cerrar()
  const aviso = avisoDeQuitada(pedido.numero, resultado.data)
  avisarExito(
    aviso.mensaje,
    aviso.verLaPapelera
      ? { etiqueta: 'Ver la papelera', alHacer: pedido.verLaPapelera }
      : undefined,
  )
  return null
}

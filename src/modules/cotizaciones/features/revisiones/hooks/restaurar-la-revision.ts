import { enviarAccion } from '@/shared/lib/enviar-accion'
import { MENSAJE_SIN_CONEXION, MENSAJE_SIN_RESPUESTA, type ErrorApp } from '@/shared/lib/errores'
import { avisar, avisarConDeshacer, avisarError, avisarExito } from '@/shared/ui/toasts'
import { avisoDeRestaurada, type RevisionRestaurada } from '../../../entities/restaurar-revision'
import { restaurarRevision } from '../actions/restaurar-revision'

// Restaurar desde su confirmación y deshacerlo desde el aviso (deshacer es restaurar la que era la última). Como quitar la final: cierra la URL y avisa antes de
// volver, porque la página se vuelve a dibujar con la versión nueva.

export type FalloDeRestaurar = { error: ErrorApp; recargar: boolean }

const NO_SE_RESTAURO = 'No se pudo restaurar.'
const NO_SABEMOS = 'No sabemos si se restauró: recarga para verlo.'
const SIN_LLEGAR = new Set([MENSAJE_SIN_CONEXION, MENSAJE_SIN_RESPUESTA])

function falloDe(error: ErrorApp, sinRed: boolean): FalloDeRestaurar {
  if (error.codigo === 'conflicto' || error.causa === 'final_bloqueada') {
    return { error, recargar: true }
  }
  if (error.codigo === 'inesperado' && !sinRed && !SIN_LLEGAR.has(error.mensaje)) {
    return { error: { codigo: 'inesperado', mensaje: NO_SABEMOS }, recargar: true }
  }
  return { error, recargar: false }
}

const enviar = (cotizacionId: string, revision: number, actualizadoEn: string) =>
  enviarAccion<RevisionRestaurada>(
    restaurarRevision({
      cotizacionId,
      revision,
      actualizadoEnEsperado: actualizadoEn,
      intento: crypto.randomUUID(),
    }),
    NO_SE_RESTAURO,
  )

async function deshacer(
  cotizacionId: string,
  revision: number,
  actualizadoEn: string,
  alCambiar: () => void,
) {
  const resultado = await enviar(cotizacionId, revision, actualizadoEn)
  if (!resultado.ok) {
    avisarError(resultado.error)
    return
  }
  alCambiar()
  avisarExito('Se deshizo la restauración.')
}

// Devuelve nulo si entró (ya avisó), o lo que hay que decir adentro.
export async function restaurarLaRevision(pedido: {
  cotizacionId: string
  revision: number
  // Lo que se anunció: la versión que se exige y la última de antes, a la que «Deshacer» vuelve.
  anunciado: { actualizadoEn: string; ultima: number }
  // Cierra la URL.
  cerrar: () => void
  // Quien lee sus revisiones fuera de la página (el resumen) las vuelve a leer.
  alCambiar: () => void
}): Promise<FalloDeRestaurar | null> {
  const { cotizacionId, anunciado, alCambiar } = pedido
  const resultado = await enviar(cotizacionId, pedido.revision, anunciado.actualizadoEn)
  if (!resultado.ok) {
    return falloDe(resultado.error, 'sinRed' in resultado)
  }
  pedido.cerrar()
  alCambiar()
  const mensaje = avisoDeRestaurada(resultado.data)
  if (resultado.data.sinCambios) {
    avisar(mensaje)
  } else {
    avisarConDeshacer(mensaje, () => {
      void deshacer(cotizacionId, anunciado.ultima, resultado.data.actualizadoEn, alCambiar)
    })
  }
  return null
}

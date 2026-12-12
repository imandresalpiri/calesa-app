// Lo que llega a la persona cuando la base rechaza guardar o mover una tabla de ayuda al cotizar. Puro: lo usa `infra/cotizador/escribir-ayuda.ts`.
// `repuestos_cotizador_ayuda_guardar|mover` levantan el mensaje ya escrito y, si es de un campo, lo nombran en `hint` (`titulo`, `moneda`, `filas`,
// `filas.<i>.texto|monto|hasta`, `hacia`).
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { errorDePostgrest } from '@/shared/lib/errores'
import { SIN_PERMISO_PARA_EL_COTIZADOR } from './errores-de-configuracion'

export type ErrorDeAyuda = { code?: string | null; message: string; hint?: string | null }

const CAMPO = /^(titulo|moneda|filas|hacia|filas\.\d+\.(texto|monto|hasta))$/
const CODIGOS_DE_CAMPO: ReadonlySet<string> = new Set(['22023', '23505', '23514'])

// En su fila, «Fila 2: "Hasta" tiene que…» sobra el «Fila 2: ».
function enSuCampo(campo: string, mensaje: string): string {
  if (!campo.startsWith('filas.')) return mensaje
  const sinFila = mensaje.replace(/^Fila \d+: /, '')
  return sinFila.charAt(0).toUpperCase() + sinFila.slice(1)
}

/** El error de la base, dicho para la persona y, si nombra un campo, también en ese campo. */
export function rechazoDeAyuda(error: ErrorDeAyuda): ResultadoDeAccion<never> {
  const code = error.code ?? null
  if (code === '42501') {
    return { ok: false, error: { codigo: 'sin_permiso', mensaje: SIN_PERMISO_PARA_EL_COTIZADOR } }
  }
  const app = errorDePostgrest({ code, message: error.message })
  const campo = error.hint ?? ''
  if (code !== null && CODIGOS_DE_CAMPO.has(code) && CAMPO.test(campo)) {
    return { ok: false, error: app, porCampo: { [campo]: enSuCampo(campo, app.mensaje) } }
  }
  return { ok: false, error: app }
}

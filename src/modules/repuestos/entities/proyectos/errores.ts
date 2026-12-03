// Lo que llega a la persona cuando la base rechaza crear un proyecto (8.09-1, C4). Puro: lo usa `infra/proyectos/crear.ts`. El `hint` de la base nombra el campo; aquí se
// traduce al del formulario para escribir el motivo junto a él.
import { z } from 'zod'
import {
  SIN_ACCIONES,
  pedidoDe,
  resolverAcciones,
  type AccionesDeUnAviso,
} from '@/shared/lib/acciones-del-aviso'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { errorDePostgrest } from '@/shared/lib/errores'
import { rutaDelFlujoDeRepuestos } from '@/shared/lib/rutas'

export const SIN_PERMISO_PARA_CREAR_PROYECTOS =
  'No tienes permiso para crear proyectos de repuestos.'
export const SIN_PERMISO_PARA_CERRAR_PROYECTOS =
  'No tienes permiso para cerrar ni reabrir proyectos de repuestos.'
export const SIN_PERMISO_PARA_ELIMINAR_PROYECTOS =
  'No tienes permiso para eliminar ni restaurar proyectos de repuestos.'
export const NO_SE_LEYO_EL_PROYECTO = 'No pudimos leer la respuesta. Recarga para ver cómo quedó.'

const CAMPO_DEL_FORMULARIO: Record<string, string> = {
  vehiculo_id: 'vehiculoId',
  vehiculo_etiqueta: 'vehiculoEtiqueta',
  vin: 'vin',
  lead_id: 'leadId',
  cliente_nombre: 'clienteNombre',
  cliente_telefono: 'clienteTelefono',
  notas: 'notas',
}

export type ErrorAlCrear = {
  code?: string | null
  message: string
  hint?: string | null
  details?: string | null
}

// Por qué el origen del vehículo no deja crear: `details` de la base, «clave:id del origen».
const CAUSAS_DEL_ORIGEN = ['origen_sin_repuestos', 'origen_sin_fases'] as const

function causaDelOrigen(texto: string | null | undefined) {
  const [clave, origenId] = (texto ?? '').split(':')
  const causa = CAUSAS_DEL_ORIGEN.find((cada) => cada === clave)
  return causa && z.guid().safeParse(origenId).success
    ? { causa, origenId: origenId ?? '', texto: texto ?? '' }
    : null
}

/** En qué orígenes quien mira puede destrabar el alta: cambiar «Usa repuestos» y configurar su flujo. Lo arma la página con `origenesCon()`. */
export type DondePuedeDestrabar = {
  usaRepuestos: 'todos' | readonly string[]
  flujo: 'todos' | readonly string[]
}

const vale = (donde: 'todos' | readonly string[], origenId: string) =>
  donde === 'todos' || donde.includes(origenId)

/** La salida de un rechazo por el origen del vehículo (`ErrorApp.causa`): ir a sus Fases › Repuestos o a quién pedírselo. Otra causa no tiene salida propia. */
export function accionesDelRechazo(
  causa: string | null | undefined,
  donde: DondePuedeDestrabar,
): AccionesDeUnAviso {
  const leida = causaDelOrigen(causa)
  if (leida === null) return SIN_ACCIONES
  const ruta = rutaDelFlujoDeRepuestos(leida.origenId)
  return resolverAcciones([
    leida.causa === 'origen_sin_repuestos'
      ? {
          accion: { tipo: 'ir', etiqueta: 'Configurar repuestos', ruta },
          puede: vale(donde.usaRepuestos, leida.origenId),
          pedido: pedidoDe('encender repuestos en ese origen'),
        }
      : {
          accion: { tipo: 'ir', etiqueta: 'Configurarlo', ruta },
          puede: vale(donde.flujo, leida.origenId),
          pedido: pedidoDe('configurar ese flujo'),
        },
  ])
}

/** El error de la base, dicho para la persona y, si nombra un campo, junto a él. */
export function rechazoDeProyecto(error: ErrorAlCrear): ResultadoDeAccion<never> {
  const base = errorDePostgrest({ code: error.code ?? null, message: error.message })
  const causa = causaDelOrigen(error.details)
  const app = causa === null ? base : { ...base, causa: causa.texto }
  const campo = error.hint ? CAMPO_DEL_FORMULARIO[error.hint] : undefined
  if (campo && app.codigo !== 'inesperado') {
    return { ok: false, error: app, porCampo: { [campo]: app.mensaje } }
  }
  return { ok: false, error: app }
}

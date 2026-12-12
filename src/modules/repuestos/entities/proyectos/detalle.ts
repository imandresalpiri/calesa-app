import { z } from 'zod'
import {
  COLUMNAS_DEL_FLUJO_DEL_PROYECTO,
  esquemaDelFlujoDelProyecto,
  type FlujoDeRepuestos,
} from '../nucleo/flujo'

// Un proyecto de repuestos para su pantalla `/repuestos/[id]` (8.09-2, C1). Puro: `infra/proyectos/leer.ts` lo arma. Trae el id del lead del cliente (la página lo lee
// aparte, con `leads.ver`, para la cabecera) y el nombre y teléfono escritos a mano, que sólo cuentan sin lead.
export type ProyectoDetallado = {
  id: string
  numero: number
  vehiculoId: string | null
  // Del proyecto externo: lo que la persona escribió en vez de un vehículo.
  vehiculoEtiqueta: string | null
  vin: string | null
  // El cliente: el lead (sólo su id; nulo en un proyecto sin lead) o, en los viejos, el nombre escrito a mano.
  leadId: string | null
  clienteNombre: string | null
  clienteTelefono: string | null
  notas: string | null
  // ISO; nulo = abierto.
  cerradoEn: string | null
  // ISO: la versión que esperan cerrar y reabrir.
  actualizadoEn: string
  // El flujo que recorren sus ítems: no cambia aunque su vehículo cambie de origen, se elimine o se purgue.
  flujo: FlujoDeRepuestos
}

export const COLUMNAS_DE_PROYECTO =
  `id, numero, vehiculo_id, vehiculo_etiqueta, vin, lead_id, cliente_nombre, cliente_telefono, notas, cerrado_en, actualizado_en, ${COLUMNAS_DEL_FLUJO_DEL_PROYECTO}` as const

const esquemaDeProyecto = z.object({
  id: z.guid(),
  numero: z.number().int().positive(),
  vehiculo_id: z.guid().nullable(),
  vehiculo_etiqueta: z.string().nullable(),
  vin: z.string().nullable(),
  lead_id: z.guid().nullable(),
  cliente_nombre: z.string().nullable(),
  cliente_telefono: z.string().nullable(),
  notas: z.string().nullable(),
  cerrado_en: z.string().nullable(),
  actualizado_en: z.string(),
  flujo: esquemaDelFlujoDelProyecto,
})

/** La fila de `repuestos_proyectos`; nulo si no tiene la forma esperada. */
export function proyectoDetalladoDesde(dato: unknown): ProyectoDetallado | null {
  const leido = esquemaDeProyecto.safeParse(dato)
  if (!leido.success) {
    return null
  }
  const p = leido.data
  return {
    id: p.id,
    numero: p.numero,
    vehiculoId: p.vehiculo_id,
    vehiculoEtiqueta: p.vehiculo_etiqueta,
    vin: p.vin,
    leadId: p.lead_id,
    clienteNombre: p.cliente_nombre,
    clienteTelefono: p.cliente_telefono,
    notas: p.notas,
    cerradoEn: p.cerrado_en,
    actualizadoEn: p.actualizado_en,
    flujo: p.flujo,
  }
}

/** Un `id` de la URL que ni es guid no se consulta: es el mismo «no existe» que un proyecto que la RLS no deja ver (D49). */
export function esIdDeProyecto(id: string): boolean {
  return z.guid().safeParse(id).success
}

export const PROYECTO_YA_NO_ESTA =
  'Este proyecto ya no está disponible: no existe o ya no tienes acceso.'

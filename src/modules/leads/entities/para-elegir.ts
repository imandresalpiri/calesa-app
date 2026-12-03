// Los leads que se ofrecen en una lista para elegir desde la pantalla de otro módulo (el alta de un proyecto de repuestos): nombre, números y asesor.
// Nunca el teléfono, ni para mostrarlo ni para buscar. Puro.
import { z } from 'zod'
import { CAMPOS_DE_NUMEROS, numerosDesde, type NumerosDeLead } from '@/shared/lib/numeros-de-lead'
import type { DatosDeTarjeta } from './tarjeta-de-lead'

export type LeadParaElegir = {
  id: string
  nombre: string
  numeros: NumerosDeLead
  // El nombre de su dueño; nulo si no tiene o no llegó.
  asesor: string | null
}

export const COLUMNAS_DEL_LEAD_PARA_ELEGIR =
  'id, nombre, numero, numero_propio, numero_propio_creador'

const esquema = z.array(z.object({ id: z.guid(), nombre: z.string(), ...CAMPOS_DE_NUMEROS }))

/** Las filas de `leads_vista`, todavía sin asesor; nulo si no tienen la forma esperada. */
export function leadsParaElegirDesde(filas: unknown): LeadParaElegir[] | null {
  const leidas = esquema.safeParse(filas)
  return leidas.success
    ? leidas.data.map((fila) => ({
        id: fila.id,
        nombre: fila.nombre,
        numeros: numerosDesde(fila),
        asesor: null,
      }))
    : null
}

/** Cada lead con el nombre de su dueño (`leads_de_la_pagina()`), en el mismo orden. */
export function conAsesores(
  leads: readonly LeadParaElegir[],
  datos: ReadonlyMap<string, DatosDeTarjeta>,
): LeadParaElegir[] {
  return leads.map((lead) => ({ ...lead, asesor: datos.get(lead.id)?.duenoNombre ?? null }))
}

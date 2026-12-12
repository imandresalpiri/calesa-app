// Un lead para enlazarlo desde la pantalla de otro módulo (la cabecera de un proyecto de repuestos, el lead que deja el alta en su formulario): su nombre,
// sus números como siempre, si está en la cartera de quien mira y su teléfono principal como lo entrega `leads_vista` (completo para la cartera, enmascarado para el resto,
// igual que la ficha). Nunca de la tabla `leads`. Puro: lo arma `infra/queries/lead-para-enlazar.ts`.
import { z } from 'zod'
import type { Resultado } from '@/shared/lib/errores'
import { CAMPOS_DE_NUMEROS, numerosDesde, type NumerosDeLead } from '@/shared/lib/numeros-de-lead'

export type LeadParaEnlazar = {
  id: string
  nombre: string
  numeros: NumerosDeLead
  // Falso = quien mira lo ve por su alcance, pero no es de su cartera: se dice «Fuera de tu cartera».
  enCartera: boolean
  // El principal tal como lo da la base a quien mira (enmascarado fuera de su cartera) y el código de país del lead; nulos si no hay.
  telefono: string | null
  telefonoCc: string | null
}

// Lo que se pide de `leads_vista`: el teléfono sólo de su columna ya enmascarada (`telefono_principal`), nunca de `leads`.
export const COLUMNAS_DEL_LEAD_PARA_ENLAZAR =
  'id, nombre, numero, numero_propio, numero_propio_creador, en_cartera, telefono_principal, telefono_cc'

const esquema = z.object({
  id: z.guid(),
  nombre: z.string(),
  en_cartera: z.boolean(),
  telefono_principal: z.string().nullable().optional(),
  telefono_cc: z.string().nullable().optional(),
  ...CAMPOS_DE_NUMEROS,
})

/** La fila de `leads_vista`; nula si no tiene la forma esperada. */
export function leadParaEnlazarDesde(fila: unknown): LeadParaEnlazar | null {
  const leida = esquema.safeParse(fila)
  return leida.success
    ? {
        id: leida.data.id,
        nombre: leida.data.nombre,
        numeros: numerosDesde(leida.data),
        enCartera: leida.data.en_cartera,
        telefono: leida.data.telefono_principal ?? null,
        telefonoCc: leida.data.telefono_cc ?? null,
      }
    : null
}

// Lee un lead por id con la sesión de quien mira. `ok(null)`: la lectura respondió sin fila (no existe, está en la papelera, en el limbo o no se ve: no se
// distinguen); un error de la lectura es un error, nunca «no se ve».
export type LectorDeLeadParaEnlazar = (id: string) => Promise<Resultado<LeadParaEnlazar | null>>

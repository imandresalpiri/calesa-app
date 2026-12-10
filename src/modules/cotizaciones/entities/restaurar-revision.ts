// Restaurar una revisión (glosario): lo que cambiaría (`cotizacion_restaurar_efectos()`), lo que hizo (`cotizacion_restaurar_revision()`) y por qué la base no la
// restaura, leído de su código y su `hint`. La base ya recorta los cambios a lo que quien mira edita; acá sólo se leen con Zod. Nada de React ni de Supabase.
import { z } from 'zod'
import { FORMATOS, MAXIMO_DE_DECIMALES, type Formato } from './nodos'

// Lo escrito en una celda: un número, el interruptor de una bandera, o nada (lo automático).
export type ValorEscrito = number | boolean | null

export type CambioQueRestaura = {
  nodo: string
  etiqueta: string
  parte: 'inputs' | 'banderas' | 'overrides'
  // `de` es lo de hoy y `a` lo de la revisión.
  de: ValorEscrito
  a: ValorEscrito
  formato: Formato
  decimales: number | undefined
}

type DeA = { de: string | null; a: string | null }

export type EfectosDeRestaurar = {
  // La versión sobre la que se anunció: restaurar la exige.
  actualizadoEn: string
  // La última revisión de hoy: a la que «Deshacer» vuelve.
  ultima: number
  creadaEn: string
  cambios: CambioQueRestaura[]
  variante: (DeA & { etiqueta: string }) | null
  titulo: DeA | null
  modo: DeA | null
  notas: boolean
  // El «Ver total Bs» que quedaría, si cambia.
  verTotalBs: boolean | null
  // Algo que quien mira no edita era distinto: no vuelve.
  parcial: boolean
}

const deA = z.object({ de: z.string().nullable(), a: z.string().nullable() })
const valor = z.union([z.number(), z.boolean(), z.null()])

const esquema = z.object({
  actualizado_en: z.string().min(10),
  ultima: z.number().int(),
  creada_en: z.string().min(10),
  cambios: z.array(
    z.object({
      nodo: z.string().min(1),
      etiqueta: z.string(),
      parte: z.enum(['inputs', 'banderas', 'overrides']),
      de: valor,
      a: valor,
      formato: z.enum(FORMATOS),
      decimales: z.int().min(0).max(MAXIMO_DE_DECIMALES).nullable(),
    }),
  ),
  variante: deA.extend({ etiqueta: z.string() }).nullable(),
  titulo: deA.nullable(),
  modo: deA.nullable(),
  notas: z.boolean(),
  ver_total_bs: z.boolean().nullable(),
  parcial: z.boolean(),
})

export function efectosDeRestaurarDesde(crudo: unknown): EfectosDeRestaurar | null {
  const leido = esquema.safeParse(crudo)
  if (!leido.success) {
    return null
  }
  const e = leido.data
  return {
    actualizadoEn: e.actualizado_en,
    ultima: e.ultima,
    creadaEn: e.creada_en,
    cambios: e.cambios.map((c) => ({ ...c, decimales: c.decimales ?? undefined })),
    variante: e.variante,
    titulo: e.titulo,
    modo: e.modo,
    notas: e.notas,
    verTotalBs: e.ver_total_bs,
    parcial: e.parcial,
  }
}

// Sin nada distinto a la vista ni oculto, restaurar no escribe: no se ofrece confirmar.
export const quedaIgual = (e: EfectosDeRestaurar) =>
  e.cambios.length === 0 &&
  [e.variante, e.titulo, e.modo, e.verTotalBs].every((cambio) => cambio === null) &&
  !e.notas &&
  !e.parcial

// Lo que hizo restaurar: `sinCambios`, no había qué escribir; `parcial`, quedó distinto algo que quien restaura no edita; y la versión en que quedó.
export type RevisionRestaurada = { sinCambios: boolean; parcial: boolean; actualizadoEn: string }

export function avisoDeRestaurada({
  sinCambios,
  parcial,
}: Pick<RevisionRestaurada, 'sinCambios' | 'parcial'>): string {
  if (sinCambios) {
    return 'La cotización ya estaba así: no se cambió nada.'
  }
  return parcial ? 'Se restauró lo que puedes ver.' : 'Revisión restaurada.'
}

export const REVISION_NO_RESTAURABLE = 'Esa revisión no guarda lo suficiente para volver a ella.'

// El `hint` de un rechazo que es de la pantalla: no guarda lo suficiente, ya es la final, o no es de esta cotización.
export type CausaDeRestaurar = 'revision_no_restaurable' | 'final_bloqueada' | 'revision'

const RECHAZOS: Readonly<Record<CausaDeRestaurar, { code: string; mensaje: string }>> = {
  revision_no_restaurable: { code: '22023', mensaje: REVISION_NO_RESTAURABLE },
  final_bloqueada: { code: '23514', mensaje: 'Es la final: quítale la final para restaurar.' },
  revision: { code: '22023', mensaje: 'Esa revisión ya no está.' },
}

// La causa y su texto propio, o nulo si el rechazo no es uno de éstos (los demás traen el suyo).
export function rechazoDeRestaurar(error: {
  code?: string | null
  hint?: string | null
}): { causa: CausaDeRestaurar; mensaje: string } | null {
  const causa = (Object.keys(RECHAZOS) as CausaDeRestaurar[]).find(
    (c) => c === error.hint && RECHAZOS[c].code === error.code,
  )
  return causa === undefined ? null : { causa, mensaje: RECHAZOS[causa].mensaje }
}

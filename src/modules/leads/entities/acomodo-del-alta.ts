// El acomodo de «Nuevo lead» (docs/GLOSARIO.md › «Acomodo del alta»): qué tarjetas tiene el formulario, dónde va cada una en una rejilla libre de
// 12 columnas y qué controles lleva, en orden, cada uno con su ancho. Lo guarda `ajustes_leads.alta_acomodo` (nulo: el de fábrica, que se calcula
// del layout). Su forma la valida la base (`_alta_acomodo_motivo()`) y su espejo, `validarElAcomodo()`. Nada de React.
import { z } from 'zod'
import type { PiezaEnLaRejilla } from '@/shared/lib/rejilla/rejilla'

export const ANCHOS_DEL_CAMPO = ['tercio', 'mitad', 'entera'] as const
// Cuánto ocupa un control dentro de su tarjeta (una sub-rejilla de 6: 2, 3 o 6; en una tarjeta angosta, todos enteros).
export type AnchoDelCampo = (typeof ANCHOS_DEL_CAMPO)[number]

export const ETIQUETA_DEL_ANCHO: Readonly<Record<AnchoDelCampo, string>> = {
  tercio: '1/3',
  mitad: '1/2',
  entera: 'Entera',
}

// Los controles que no son campos configurables: tienen su clave reservada (`CLAVES_RESERVADAS_DE_LEAD`) y se mueven como un campo.
export const CONTROL_DEL_ALTA = {
  telefono: 'telefono_principal',
  nombre: 'nombre',
  extras: 'telefonos_extra',
  tipo: 'tipo',
  origen: 'origen',
} as const
export const CONTROLES_FIJOS_DEL_ALTA: readonly string[] = Object.values(CONTROL_DEL_ALTA)
// Se mueven, nunca se quitan: la base exige que estén (`_alta_acomodo_motivo()` repite la lista).
export const OBLIGATORIOS_DEL_ACOMODO: readonly string[] = [
  CONTROL_DEL_ALTA.telefono,
  CONTROL_DEL_ALTA.nombre,
]

export const esControlFijo = (clave: string): boolean => CONTROLES_FIJOS_DEL_ALTA.includes(clave)

// Los topes de la base (`_alta_acomodo_motivo()` los repite).
export const TOPE_DE_TARJETAS = 20
export const TOPE_DE_CAMPOS_DEL_ACOMODO = 200
export const ALTO_MAXIMO_DEL_ACOMODO = 6
export const TOPE_DE_BYTES_DEL_ACOMODO = 32768
export const TOPE_DEL_TITULO_DE_TARJETA = 60
export const TOPE_DE_LA_NOTA_DE_TARJETA = 120

// Los ids de las tarjetas de fábrica; una de un grupo es `grupo-<id del grupo>` y una agregada en el editor, `t-<n>`.
export const TARJETA_DEL_ALTA = {
  contacto: 'contacto',
  notas: 'notas',
  clasificacion: 'clasificacion',
  otros: 'otros',
} as const
export const idDeLaTarjetaDelGrupo = (grupoId: string): string => `grupo-${grupoId}`

// Lo guardado se lee con tolerancia: `titulo` y `nota` ausentes son nulos (el automático) y una clave de más no molesta.
const textoONulo = z
  .string()
  .nullish()
  .transform((v) => v ?? null)

export const esquemaDelCampoDelAcomodo = z.object({
  clave: z.string(),
  ancho: z.enum(ANCHOS_DEL_CAMPO),
})

export const esquemaDeLaTarjetaDelAcomodo = z.object({
  id: z.string(),
  // Nulo: el automático (el nombre del grupo o el de fábrica).
  titulo: textoONulo,
  // Nulo: la automática («Opcionales.», los obligatorios); '' es sin descripción.
  nota: textoONulo,
  columna: z.int(),
  fila: z.int(),
  ancho: z.int(),
  alto: z.int(),
  campos: z.array(esquemaDelCampoDelAcomodo),
})

export const esquemaDelAcomodo = z.object({
  version: z.literal(1),
  tarjetas: z.array(esquemaDeLaTarjetaDelAcomodo),
})

export type CampoDelAcomodo = z.output<typeof esquemaDelCampoDelAcomodo>
export type TarjetaDelAcomodo = z.output<typeof esquemaDeLaTarjetaDelAcomodo>
export type AcomodoDelAlta = z.output<typeof esquemaDelAcomodo>

// Lo que se leyó: el de fábrica (nulo), uno propio, o uno que no se pudo leer (el alta usa el de fábrica y la página ofrece «Restablecer»).
export type LecturaDelAcomodo =
  { estado: 'fabrica' } | { estado: 'propio'; acomodo: AcomodoDelAlta } | { estado: 'ilegible' }

export const ACOMODO_DE_FABRICA: LecturaDelAcomodo = { estado: 'fabrica' }

// El lugar de una tarjeta como pieza de la rejilla, y al revés.
export const lugarDeLaTarjeta = (t: TarjetaDelAcomodo): PiezaEnLaRejilla => ({
  posicion: { columna: t.columna, fila: t.fila },
  ancho: t.ancho,
  alto: t.alto,
})

export const conLugar = (t: TarjetaDelAcomodo, lugar: PiezaEnLaRejilla): TarjetaDelAcomodo => ({
  ...t,
  columna: lugar.posicion.columna,
  fila: lugar.posicion.fila,
  ancho: lugar.ancho,
  alto: lugar.alto,
})

// La pieza elegida en el editor (`?pieza=`): una tarjeta o un control.
export type PiezaDelAcomodo = { tipo: 'tarjeta'; id: string } | { tipo: 'campo'; clave: string }

export const CLAVE_DE_LA_PIEZA = 'pieza'
export const PANEL_RESTABLECER_ACOMODO = 'restablecer-acomodo'

export const textoDeLaPieza = (p: PiezaDelAcomodo): string =>
  p.tipo === 'tarjeta' ? `tarjeta-${p.id}` : `campo-${p.clave}`

// `tarjeta-<id>` o `campo-<clave>`; cualquier otra cosa, nula.
export function piezaDesde(texto: string | null | undefined): PiezaDelAcomodo | null {
  if (!texto) return null
  const tarjeta = /^tarjeta-([a-z0-9-]{1,48})$/.exec(texto)
  if (tarjeta?.[1]) return { tipo: 'tarjeta', id: tarjeta[1] }
  const campo = /^campo-([a-z][a-z0-9_]{1,40})$/.exec(texto)
  if (campo?.[1]) return { tipo: 'campo', clave: campo[1] }
  return null
}

// La ayuda al cotizar repuestos: las tablas de ayuda de la empresa (título, moneda y filas de texto con un monto o un rango) que se leen al costado
// de la hoja. Puro. Los topes viven aquí y la RPC `repuestos_cotizador_ayuda_guardar` los repite; los decimales llegan como texto (`::text`) y nunca
// entran al snapshot ni a la fórmula.
import { z } from 'zod'

import { cortarAlTope } from '@/shared/lib/conteo'

/** Cuenta todas las tablas, también las desactivadas: no hay borrar, una desactivada se renombra y se reusa. */
export const TOPE_DE_TABLAS_DE_AYUDA = 20
export const TOPE_DE_FILAS_DE_AYUDA = 100
export const LARGO_DEL_TITULO_DE_AYUDA = 80
export const LARGO_DEL_TEXTO_DE_AYUDA = 120
/** El parámetro de la URL de la hoja: `?ayuda=abierta|cerrada`. */
export const CLAVE_DE_LA_AYUDA = 'ayuda'

export const COLUMNAS_DE_AYUDA =
  'id, moneda, titulo, orden, activa, actualizado_en, filas:repuestos_cotizador_ayudas_filas(texto, monto::text, hasta::text, orden)'

export type FilaDeAyuda = { texto: string; monto: string; hasta: string | null }

export type TablaDeAyuda = {
  id: string
  moneda: string
  titulo: string
  orden: number
  activa: boolean
  /** La versión, como la escribe la base (con microsegundos): nunca pasa por `Date`. */
  actualizadoEn: string
  filas: FilaDeAyuda[]
  hayMasFilas: boolean
}

/** Lo que llega a la hoja: si la lectura falla, la página sigue y la sección lo dice. */
export type LecturaDeLaAyuda = { ok: true; tablas: TablaDeAyuda[]; hayMas: boolean } | { ok: false }

const decimal = z.string().regex(/^\d+(\.\d+)?$/)

const esquemaDeFila = z.object({
  texto: z.string(),
  monto: decimal,
  hasta: decimal.nullable(),
  orden: z.number().int(),
})

const esquemaDeTabla = z
  .object({
    id: z.guid(),
    moneda: z.string(),
    titulo: z.string(),
    orden: z.number().int(),
    activa: z.boolean(),
    actualizado_en: z.string(),
    filas: z.array(esquemaDeFila),
  })
  .transform((t): TablaDeAyuda => {
    const ordenadas = [...t.filas].sort((a, b) => a.orden - b.orden)
    const { filas, hayMas } = cortarAlTope(ordenadas, TOPE_DE_FILAS_DE_AYUDA)
    return {
      id: t.id,
      moneda: t.moneda.trim(),
      titulo: t.titulo,
      orden: t.orden,
      activa: t.activa,
      actualizadoEn: t.actualizado_en,
      filas: filas.map(({ texto, monto, hasta }) => ({ texto, monto, hasta })),
      hayMasFilas: hayMas,
    }
  })

/** Las tablas leídas (con sus filas embebidas, tope + 1); nulo si alguna no tiene la forma esperada. */
export function tablasDeAyudaDesde(datos: unknown): TablaDeAyuda[] | null {
  const leido = z.array(esquemaDeTabla).safeParse(datos)
  return leido.success ? leido.data : null
}

/** La tabla que devuelve la RPC al guardar; nula si no tiene la forma esperada. */
export function tablaDeAyudaDesde(dato: unknown): TablaDeAyuda | null {
  const leido = esquemaDeTabla.safeParse(dato)
  return leido.success ? leido.data : null
}

/** Las primeras `n` filas y cuántas quedan, para la tarjeta de Configuración. */
export function resumenDeLaTabla(
  tabla: Pick<TablaDeAyuda, 'filas' | 'hayMasFilas'>,
  n: number,
): { filas: FilaDeAyuda[]; quedan: number; hayMas: boolean } {
  return {
    filas: tabla.filas.slice(0, n),
    quedan: Math.max(0, tabla.filas.length - n),
    hayMas: tabla.hayMasFilas,
  }
}

/** Abierta al entrar: el parámetro manda (`abierta` | `cerrada`); sin él, la preferencia de la persona (sin elegir = cerrada). */
export function ayudaAbiertaAlEntrar(
  parametro: string | undefined,
  preferida: boolean | null,
): boolean {
  if (parametro === 'abierta') return true
  if (parametro === 'cerrada') return false
  return preferida === true
}

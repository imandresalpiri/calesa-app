// Por qué un acomodo de un alta no se puede guardar: espejo de `_acomodo_del_alta_motivo()` de la base, con los mismos motivos y en el mismo orden
// (su test los compara en PGlite). Cada alta dice sus obligatorios (`ObligatoriosDelAcomodo`), como la base los recibe. Se corre antes de guardar; la
// base lo vuelve a comprobar. No mira si cada clave existe: eso lo limpia `limpiarParaGuardar()`. Pura.
import { COLUMNAS_DE_LA_REJILLA, FILAS_DE_LA_REJILLA, sePisan } from '@/shared/lib/rejilla/rejilla'
import { esAlineacion } from './alineacion'
import {
  ALTO_MAXIMO_DEL_ACOMODO,
  TOPE_DE_BYTES_DEL_ACOMODO,
  TOPE_DE_CAMPOS_DEL_ACOMODO,
  TOPE_DE_LA_NOTA_DE_TARJETA,
  TOPE_DE_TARJETAS,
  TOPE_DEL_TITULO_DE_TARJETA,
  lugarDeLaTarjeta,
  esquemaDelAcomodo,
  type AcomodoDelAlta,
  type LecturaDelAcomodo,
  type TarjetaDelAcomodo,
} from './forma'

export type ValidacionDelAcomodo = { ok: true } | { ok: false; motivo: string }

// Los controles que un acomodo tiene que llevar y lo que se dice si falta alguno (`p_obligatorios` y `p_falta` de la base).
export type ObligatoriosDelAcomodo = { claves: readonly string[]; motivo: string }

const ID_VALIDO = /^[a-z0-9-]{1,48}$/
const CLAVE_VALIDA = /^[a-z][a-z0-9_]{1,40}$/
const ESPACIO_EN_UN_BORDE = /^\s|\s$/
const LUGARES = ['columna', 'fila', 'ancho', 'alto'] as const

// Las letras como las cuenta `char_length()` (puntos de código, no unidades de UTF-16).
const letras = (texto: string) => [...texto].length

// El texto de un lugar en la base es `^[0-9]{1,3}$`.
const lugarLegible = (n: number) => Number.isInteger(n) && n >= 0 && n <= 999

// Lo que admite cada número del lugar (`[desde, hasta]`).
const RANGOS: Readonly<Record<(typeof LUGARES)[number], readonly [number, number]>> = {
  columna: [1, COLUMNAS_DE_LA_REJILLA],
  fila: [1, FILAS_DE_LA_REJILLA],
  ancho: [1, COLUMNAS_DE_LA_REJILLA],
  alto: [1, ALTO_MAXIMO_DEL_ACOMODO],
}

const tituloInvalido = (titulo: string) =>
  letras(titulo) < 1 ||
  letras(titulo) > TOPE_DEL_TITULO_DE_TARJETA ||
  ESPACIO_EN_UN_BORDE.test(titulo)

function motivoDelTexto(t: TarjetaDelAcomodo, nombre: string): string | null {
  if (t.titulo !== null && tituloInvalido(t.titulo)) {
    return `El título de «${t.id}» tiene de 1 a 60 letras, sin espacios en los bordes.`
  }
  if (t.nota !== null && letras(t.nota) > TOPE_DE_LA_NOTA_DE_TARJETA) {
    return `La descripción de «${nombre}» tiene hasta 120 letras.`
  }
  return null
}

function motivoDelLugar(t: TarjetaDelAcomodo, nombre: string): string | null {
  if (LUGARES.some((k) => !lugarLegible(t[k]))) return `El lugar de «${nombre}» no se puede leer.`
  if (LUGARES.some((k) => t[k] < RANGOS[k][0] || t[k] > RANGOS[k][1])) {
    return `El lugar de «${nombre}» va de la columna 1 a la 12, de la fila 1 a la 200, con hasta 6 filas de alto.`
  }
  if (t.columna + t.ancho - 1 > COLUMNAS_DE_LA_REJILLA) {
    return `«${nombre}» se sale de las 12 columnas.`
  }
  return null
}

// Sin la clave, sigue a su contenedor.
const ladoInvalido = (valor: string | undefined) => valor !== undefined && !esAlineacion(valor)

function motivoDeLosLados(t: TarjetaDelAcomodo, nombre: string): string | null {
  if (ladoInvalido(t.alineacion)) return `«${nombre}» va arriba o abajo: elige una de las dos.`
  if (ladoInvalido(t.alineacion_campos)) {
    return `Los campos de «${nombre}» van arriba o abajo: elige una de las dos.`
  }
  return null
}

// Los campos de una tarjeta; `claves` junta las de todo el acomodo (un campo va una sola vez).
function motivoDeLosCampos(
  t: TarjetaDelAcomodo,
  nombre: string,
  claves: Set<string>,
): string | null {
  for (const campo of t.campos) {
    if (!CLAVE_VALIDA.test(campo.clave)) {
      return `Un campo de «${nombre}» no tiene una clave o un ancho válidos.`
    }
    if (ladoInvalido(campo.alineacion)) {
      return `El campo «${campo.clave}» va arriba o abajo: elige una de las dos.`
    }
    if (claves.has(campo.clave)) return `El campo «${campo.clave}» está dos veces en el formulario.`
    claves.add(campo.clave)
    if (claves.size > TOPE_DE_CAMPOS_DEL_ACOMODO) return 'Hasta 200 campos en el formulario.'
  }
  return null
}

// El primer par de tarjetas que se pisan, en el orden en que están.
function motivoDeLosSolapes(acomodo: AcomodoDelAlta, nombres: readonly string[]): string | null {
  const lugares = acomodo.tarjetas.map(lugarDeLaTarjeta)
  for (const [i, a] of lugares.entries()) {
    const j = lugares.findIndex((b, k) => k > i && sePisan(a, b))
    if (j >= 0) return `Dos tarjetas se pisan: «${nombres[i] ?? ''}» y «${nombres[j] ?? ''}».`
  }
  return null
}

// El peso del acomodo: la base cuenta los bytes de su texto `jsonb`, que lleva un espacio tras cada `:` y cada `,`; `JSON.stringify` no, así que aquí
// pesa un poco menos y la base decide en el borde (con 20 tarjetas y 200 campos válidos no se llega).
const bytesDe = (acomodo: AcomodoDelAlta) =>
  new TextEncoder().encode(JSON.stringify(acomodo)).length

function motivoDelTamano(acomodo: AcomodoDelAlta): string | null {
  if (bytesDe(acomodo) > TOPE_DE_BYTES_DEL_ACOMODO) {
    return 'El acomodo pasa de 32 KB: quita tarjetas o acorta sus textos.'
  }
  if (acomodo.tarjetas.length === 0) return 'El formulario necesita al menos una tarjeta.'
  if (acomodo.tarjetas.length > TOPE_DE_TARJETAS) return 'Hasta 20 tarjetas.'
  return null
}

function motivoDelAcomodo(
  acomodo: AcomodoDelAlta,
  obligatorios: ObligatoriosDelAcomodo,
): string | null {
  const delTamano = motivoDelTamano(acomodo)
  if (delTamano !== null) return delTamano
  const ids = new Set<string>()
  const claves = new Set<string>()
  const nombres: string[] = []
  for (const t of acomodo.tarjetas) {
    if (!ID_VALIDO.test(t.id)) return 'Una tarjeta no tiene un id válido.'
    if (ids.has(t.id)) return `Dos tarjetas tienen el mismo id: «${t.id}».`
    ids.add(t.id)
    // Cómo se nombra en un motivo: su título o, si es el automático, su id.
    const nombre = t.titulo ?? t.id
    const motivo =
      motivoDelTexto(t, nombre) ??
      motivoDelLugar(t, nombre) ??
      motivoDeLosLados(t, nombre) ??
      motivoDeLosCampos(t, nombre, claves)
    if (motivo !== null) return motivo
    nombres.push(nombre)
  }
  if (!obligatorios.claves.every((clave) => claves.has(clave))) {
    return obligatorios.motivo
  }
  return motivoDeLosSolapes(acomodo, nombres)
}

export function validarElAcomodo(
  acomodo: AcomodoDelAlta,
  obligatorios: ObligatoriosDelAcomodo,
): ValidacionDelAcomodo {
  const motivo = motivoDelAcomodo(acomodo, obligatorios)
  return motivo === null ? { ok: true } : { ok: false, motivo }
}

// Lo guardado, leído con tolerancia: nulo es el de fábrica; lo que no tiene la forma o no pasa la validación es ilegible (el alta usa el de fábrica y
// su página ofrece «Restablecer»). Nunca tumba lo que lo lee.
export function acomodoDesde(
  crudo: unknown,
  obligatorios: ObligatoriosDelAcomodo,
): LecturaDelAcomodo {
  if (crudo === null || crudo === undefined) return { estado: 'fabrica' }
  const leido = esquemaDelAcomodo.safeParse(crudo)
  if (!leido.success || !validarElAcomodo(leido.data, obligatorios).ok)
    return { estado: 'ilegible' }
  return { estado: 'propio', acomodo: leido.data }
}

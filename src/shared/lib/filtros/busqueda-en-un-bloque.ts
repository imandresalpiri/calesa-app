import { z } from 'zod'

// La búsqueda en un bloque de una ficha (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): recorre sólo lo de un registro (los seguimientos
// de un lead) por su índice, que empieza en ese registro, y filtra el texto después. Por eso alcanzan 2 caracteres y no hace falta un
// índice de n-gramas (`MINIMO_DE_BUSQUEDA`, 3, es para lo que recorre una tabla entera). Espejo de `_patron_de_la_ficha()` de la base.
export const MINIMO_DE_BUSQUEDA_EN_UN_BLOQUE = 2
export const LARGO_DE_BUSQUEDA_EN_UN_BLOQUE = 60
export const AVISO_DE_BUSQUEDA_CORTA = `Escribe ${String(MINIMO_DE_BUSQUEDA_EN_UN_BLOQUE)} o más`

// Lo que se busca de lo escrito: sin espacios a los lados, cortado a 60 caracteres, o nada si tiene menos de 2 (no se busca).
export function terminoDelBloque(texto: string | null | undefined): string | null {
  const limpio = (texto ?? '').trim()
  const letras = [...limpio]
  if (letras.length < MINIMO_DE_BUSQUEDA_EN_UN_BLOQUE) {
    return null
  }
  return letras.slice(0, LARGO_DE_BUSQUEDA_EN_UN_BLOQUE).join('').trimEnd()
}

// Hay algo escrito, pero no alcanza para buscar: el campo dice «Escribe 2 o más».
export function esCorto(texto: string | null | undefined): boolean {
  const limpio = (texto ?? '').trim()
  return limpio !== '' && terminoDelBloque(limpio) === null
}

// El término en un límite (la lectura de `infra/`, el parámetro de una RPC). Cuenta letras, como `terminoDelBloque()` y `char_length()`: `.max()`
// contaría unidades de UTF-16 y rechazaría un término con emoji que la base acepta.
export const esquemaDelTermino = z
  .string()
  .trim()
  .refine((texto) => {
    const letras = [...texto].length
    return letras >= MINIMO_DE_BUSQUEDA_EN_UN_BLOQUE && letras <= LARGO_DE_BUSQUEDA_EN_UN_BLOQUE
  })

export const MENSAJE_DE_TERMINO_INVALIDO = 'El texto a buscar no es válido.'

// El `p_texto` de una lectura de `infra/`: sin término, nada (la lectura de siempre); con él, validado. Nulo si no es válido: no se lee.
export function textoDeLaLectura(texto: string | null | undefined): { p_texto?: string } | null {
  if (texto === null || texto === undefined) {
    return {}
  }
  const valido = esquemaDelTermino.safeParse(texto)
  return valido.success ? { p_texto: valido.data } : null
}

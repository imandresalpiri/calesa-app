import {
  formatearMonto,
  formatearMontoSinMoneda,
  formatearNumero,
  formatearPorcentaje,
} from '@/shared/lib/formato'
import { bloqueoDeLado, itemSeDibuja, type ContextoDeHoja } from './binding'
import type { Formato } from './nodos'

// La celda que llena un valor de la tabla de la ayuda (glosario: «Bloque de la ayuda», `llena`): el lado de la hoja (el principal o el secundario de un par) donde tocar
// el valor lo escribe como si se tipeara. `celda` es el nodo principal de la celda (el que la marca en la hoja) y `lado`, cuál de sus botones recibe el foco al volver. Puro:
// lo usan la ayuda y su prueba.
export type DestinoDeLaAyuda = {
  nodo: string
  celda: string
  lado: 'principal' | 'secundario'
  etiqueta: string
  formato: Formato
}

// El destino sólo si quien mira lo puede tipear ahora: la celda se dibuja y su lado no tiene candado (la base no lo dejó editar, se calcula sin poder pisarse, viene del
// vehículo, lo esconde la variante o su interruptor). Sin destino, el valor queda como texto.
export function destinoDeLaAyuda(c: ContextoDeHoja, nodo: string | null): DestinoDeLaAyuda | null {
  if (nodo === null) {
    return null
  }
  const lado = c.indice.lados.get(nodo)
  if (!lado || !itemSeDibuja(lado.celda, c) || bloqueoDeLado(nodo, c) !== undefined) {
    return null
  }
  const { celda } = lado
  const comun = { nodo, celda: celda.nodo, lado: lado.lado, etiqueta: celda.etiqueta }
  if (lado.lado === 'principal') {
    return { ...comun, formato: celda.formato }
  }
  return celda.secundario ? { ...comun, formato: celda.secundario.formato } : null
}

// Las columnas de un bloque cuyas cifras se tocan, por su clave: toda columna numérica (`cifras`, las que dibuja el bloque) escribe en la celda dueña de la ayuda
// (`propia`, su destino si se tipea ahora); la que el bloque configura para llenar otra celda que también se tipea manda esa configuración.
export function destinosDelBloque(
  c: ContextoDeHoja,
  columnas: readonly { columna: string; llena: string | null }[] | null,
  cifras: readonly string[],
  propia: DestinoDeLaAyuda | null,
): ReadonlyMap<string, DestinoDeLaAyuda> {
  const configuradas = new Map<string, DestinoDeLaAyuda>()
  for (const { columna, llena } of columnas ?? []) {
    const destino = destinoDeLaAyuda(c, llena)
    if (destino) {
      configuradas.set(columna, destino)
    }
  }
  const destinos = new Map<string, DestinoDeLaAyuda>()
  for (const columna of cifras) {
    const destino = configuradas.get(columna) ?? propia
    if (destino) {
      destinos.set(columna, destino)
    }
  }
  return destinos
}

// Por qué las cifras de la ayuda de esta celda no se tocan: lo que dice su candado o, sin él, que la hoja no se escribe ahora (guardando, en par). Nulo si se pueden tocar.
export const SIN_ESCRIBIR_AHORA = 'La hoja no se puede escribir ahora.'
export function motivoSinLlenar(
  c: ContextoDeHoja,
  celda: string,
  seEscribe: boolean,
): string | null {
  return bloqueoDeLado(celda, c) ?? (seEscribe ? null : SIN_ESCRIBIR_AHORA)
}

// Si la celda que llenó una cifra sigue con ese valor tipeado: de ahí, la fila que se usó va marcada. Otro valor (a mano, «Deshacer», ↺) la suelta.
export function sigueConElValor(c: ContextoDeHoja, nodo: string, valor: number): boolean {
  return (c.entradas.inputs.get(nodo) ?? c.entradas.overrides.get(nodo)) === valor
}

type Regional = { locale: string; monedaBase: string }

export const esDinero = (formato: Formato): boolean => formato === 'usd' || formato === 'moneda'

// El valor como lo diría la celda destino: un monto con su moneda (sin ella con `sinMoneda`, el Modo Live), un porcentaje desde su fracción (0,1494 → «14,94 %») o un
// número.
export function textoDelValor(
  valor: number,
  formato: Formato,
  r: Regional,
  sinMoneda = false,
): string {
  const monto = sinMoneda ? formatearMontoSinMoneda : formatearMonto
  switch (formato) {
    case 'usd':
      return monto(valor, { moneda: 'USD', locale: r.locale })
    case 'moneda':
      return monto(valor, { moneda: r.monedaBase, locale: r.locale })
    case 'pct':
      return formatearPorcentaje(valor, { locale: r.locale, decimales: 2 })
    case 'raw':
      return formatearNumero(valor, { locale: r.locale })
  }
}

// El nombre del botón de un valor: «Usar 14,94 % en «IVA»». Con el Modo Live (`sinMoneda`), un monto sin su moneda.
export function nombreDelValor(
  destino: DestinoDeLaAyuda,
  valor: number,
  r: Regional,
  sinMoneda: boolean,
): string {
  return `Usar ${textoDelValor(valor, destino.formato, r, sinMoneda)} en «${destino.etiqueta}»`
}

// El aviso tras tocar un valor: «IVA = 14,94 %». Con el Modo Live (`sinMoneda`), un monto sin su moneda.
export function avisoDelValor(
  destino: DestinoDeLaAyuda,
  valor: number,
  r: Regional,
  sinMoneda: boolean,
): string {
  return `${destino.etiqueta} = ${textoDelValor(valor, destino.formato, r, sinMoneda)}`
}

// «Deshacer» después de otro cambio en la hoja: lo de antes del clic ya no es lo de ahora y reponerlo borraría lo que vino después.
export const SIN_DESHACER_EN_LA_HOJA = 'Ya cambiaste la hoja: no se puede deshacer.'

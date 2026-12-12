// Dónde se pone una cifra que se toca en la ayuda al cotizar (`features/cotizador/components/ayuda/`). Puro. La celda elegida es la última de la hoja
// que recibió el foco; la cifra no entra a la fórmula por acá: se escribe en una celda como si la persona la tipeara, y la base valida al guardar.
import { aEscala, aTexto } from './decimal'
import type { LineaEditable } from './hoja-editable'

export type CampoDeLaHoja = 'descripcion' | 'cantidad' | 'costo' | 'logistica' | 'caja'
export type CampoDeMonto = 'costo' | 'logistica' | 'caja'

/** La última celda de la hoja que recibió el foco; `otra` es un campo de texto fuera de las líneas (las notas); nula, ninguna todavía. */
export type CeldaElegida = { lineaId: string; campo: CampoDeLaHoja } | 'otra' | null

/** De qué sección sale la cifra: un tramo de logística o una caja del snapshot, o una tabla de ayuda de la empresa. */
export type OrigenDeLaCifra = 'tramo' | 'caja' | 'empresa'

export type MotivoSinDestino = 'sinCelda' | 'noEsMonto' | 'cajaAjena' | 'lineaQuitada'

export const MOTIVOS_SIN_DESTINO: Record<Exclude<MotivoSinDestino, 'sinCelda'>, string> = {
  noEsMonto: 'Esa celda no lleva un monto: toca Costo, Logística o Caja.',
  cajaAjena: 'Esa caja no está entre las de esta cotización: elige una de «Cajas».',
  lineaQuitada: 'Esa línea ya no está en la hoja.',
}

export const YA_CAMBIASTE_LA_CELDA = 'Ya cambiaste esa celda: no se puede deshacer.'

export const NOMBRES_DE_CAMPO: Record<CampoDeLaHoja, string> = {
  descripcion: 'Repuesto',
  cantidad: 'Cantidad',
  costo: 'Costo',
  logistica: 'Logística',
  caja: 'Caja',
}

export type DestinoDeLaCifra =
  | { ok: true; lineaId: string; campo: CampoDeMonto; valor: string }
  | { ok: false; motivo: MotivoSinDestino }

type Pedido = {
  celda: CeldaElegida
  origen: OrigenDeLaCifra
  // Decimal como texto (canónico o del snapshot): '150', '150.5' y '150.00' son lo mismo.
  monto: string
  lineas: readonly Pick<LineaEditable, 'id'>[]
  // Los montos de las cajas de la cotización, tal como los guardó el snapshot.
  cajasDelSnapshot: readonly string[]
}

const ESCALA = 2

function enCentavos(texto: string): bigint | null {
  return aEscala(texto, ESCALA)
}

// La caja va con el texto del snapshot (el `<select>` y la base comparan ese): se busca como decimal, no como texto.
function cajaDelSnapshot(monto: bigint, cajas: readonly string[]): string | null {
  return cajas.find((c) => enCentavos(c) === monto) ?? null
}

function campoDeMonto(campo: CampoDeLaHoja): CampoDeMonto | null {
  return campo === 'costo' || campo === 'logistica' || campo === 'caja' ? campo : null
}

/**
 * Dónde va la cifra tocada, o por qué no va. Un tramo va a la Logística de la línea elegida y una caja a su Caja, con el foco en la celda que sea de
 * esa línea; una cifra de la empresa va a la celda elegida si es de monto. En Caja sólo vale un monto que esté entre las cajas de la cotización (la base
 * rechazaría otro), así que «Sin caja» nunca sale de la ayuda.
 */
export function destinoDeLaCifra({
  celda,
  origen,
  monto,
  lineas,
  cajasDelSnapshot,
}: Pedido): DestinoDeLaCifra {
  if (celda === null) return { ok: false, motivo: 'sinCelda' }
  if (celda === 'otra') return { ok: false, motivo: 'noEsMonto' }
  if (!lineas.some((l) => l.id === celda.lineaId)) return { ok: false, motivo: 'lineaQuitada' }
  const centavos = enCentavos(monto)
  if (centavos === null) return { ok: false, motivo: 'noEsMonto' }
  const campo =
    origen === 'tramo' ? 'logistica' : origen === 'caja' ? 'caja' : campoDeMonto(celda.campo)
  if (campo === null) return { ok: false, motivo: 'noEsMonto' }
  if (campo === 'caja') {
    const caja = cajaDelSnapshot(centavos, cajasDelSnapshot)
    if (caja === null) return { ok: false, motivo: 'cajaAjena' }
    return { ok: true, lineaId: celda.lineaId, campo, valor: caja }
  }
  return { ok: true, lineaId: celda.lineaId, campo, valor: aTexto(centavos, ESCALA) }
}

/** Lo que se puso desde la ayuda y lo que había antes en esa celda: para «Deshacer». */
export type UsoDeLaAyuda = {
  lineaId: string
  campo: CampoDeMonto
  valor: string
  anterior: string | null
}

export type Deshacer =
  { ok: true; lineaId: string; campo: CampoDeMonto; valor: string | null } | { ok: false }

/** «Deshacer» repone lo de antes sólo si la celda sigue con lo que se puso: si la persona ya la cambió (o quitó la línea), no se pisa. */
export function deshacerDeLaAyuda(lineas: readonly LineaEditable[], uso: UsoDeLaAyuda): Deshacer {
  const linea = lineas.find((l) => l.id === uso.lineaId)
  if (linea?.[uso.campo] !== uso.valor) return { ok: false }
  return { ok: true, lineaId: uso.lineaId, campo: uso.campo, valor: uso.anterior }
}

// «Filtro de aceite» entre comillas, o el número de la línea si no tiene nombre todavía.
function nombreDeLaLinea(linea: LineaEditable, i: number): string {
  const descripcion = linea.descripcion.trim()
  return descripcion === '' ? String(i + 1) : `«${descripcion}»`
}

/** La línea fija del panel, «Se pone en: …»: la celda elegida dicha para la persona. */
export function celdaEnTexto(celda: CeldaElegida, lineas: readonly LineaEditable[]): string {
  if (celda === null) return 'ninguna celda todavía'
  if (celda === 'otra') return 'ninguna celda de monto'
  const i = lineas.findIndex((l) => l.id === celda.lineaId)
  const linea = lineas[i]
  if (linea === undefined) return 'ninguna celda todavía'
  const nombre = nombreDeLaLinea(linea, i)
  // En Repuesto o Cantidad, un tramo o una caja igual van a su celda de esa línea: se nombra la línea.
  if (campoDeMonto(celda.campo) === null) return `la línea ${nombre}`
  return `${NOMBRES_DE_CAMPO[celda.campo]} de la línea ${nombre}`
}

// El lugar de cada pieza en una rejilla libre de una sola capa (docs/GLOSARIO.md › «Rejilla libre», «Lugar libre (de la rejilla)»), sobre una lista de
// ocupantes `{ id, lugar }`: si un lugar está libre, el primero libre donde entra una pieza, cuánto crece sin empujar a nadie, el paso de Alt+flechas y lo
// que ofrece cada campo del lugar en un inspector. Nada se corre solo: un lugar que pisa a otra pieza o se sale no se ocupa. La usa el acomodo de «Nuevo
// lead»; la hoja de cotizar tiene su versión sobre su `Diseno` (espacios, bloque «Avanzado»). Puras.
import {
  COLUMNAS_DE_LA_REJILLA,
  FILAS_DE_LA_REJILLA,
  sePisan,
  ultimaFila,
  type Direccion,
  type PiezaEnLaRejilla,
  type Posicion,
  type Tamano,
} from './rejilla'

// Una pieza de la rejilla con su id (el de la tarjeta, el de la pieza de la hoja).
export type Ocupante = { id: string; lugar: PiezaEnLaRejilla }

export type LugarLibre =
  { ok: true } | { ok: false; motivo: 'se_sale' } | { ok: false; motivo: 'pisa'; con: string }

// Si `lugar` está libre para la pieza `id` (que no cuenta: se puede mover sobre su propio lugar). Con `null`, una pieza nueva.
export function lugarLibre(
  ocupantes: readonly Ocupante[],
  id: string | null,
  lugar: PiezaEnLaRejilla,
): LugarLibre {
  const { columna, fila } = lugar.posicion
  if (
    columna < 1 ||
    fila < 1 ||
    columna + lugar.ancho - 1 > COLUMNAS_DE_LA_REJILLA ||
    fila + lugar.alto - 1 > FILAS_DE_LA_REJILLA
  ) {
    return { ok: false, motivo: 'se_sale' }
  }
  const choque = ocupantes.find((o) => o.id !== id && sePisan(o.lugar, lugar))
  return choque === undefined ? { ok: true } : { ok: false, motivo: 'pisa', con: choque.id }
}

// El primer lugar libre donde entra una pieza de ese tamaño, en orden de lectura, desde la fila `desdeLaFila` (la 1 si no se dice). Nulo si no queda ninguno
// antes de la fila 200.
export function primerLugarLibre(
  ocupantes: readonly Ocupante[],
  tamano: Tamano,
  desdeLaFila = 1,
): Posicion | null {
  for (let fila = Math.max(1, desdeLaFila); fila + tamano.alto - 1 <= FILAS_DE_LA_REJILLA; fila++) {
    for (let columna = 1; columna + tamano.ancho - 1 <= COLUMNAS_DE_LA_REJILLA; columna++) {
      const lugar = { posicion: { columna, fila }, ...tamano }
      if (lugarLibre(ocupantes, null, lugar).ok) return { columna, fila }
    }
  }
  return null
}

// Por qué no creció más: el borde de la rejilla, el tope de filas de quien la usa o la pieza de al lado.
export type Tope =
  | { lado: keyof Tamano; motivo: 'borde' | 'maximo' }
  | { lado: keyof Tamano; motivo: 'pisa'; con: string }

const acotar = (n: number, max: number) => Math.max(1, Math.min(max, Math.round(n)))

const lugarDe = (ocupantes: readonly Ocupante[], id: string) =>
  ocupantes.find((o) => o.id === id)?.lugar ?? null

type Crecida = {
  ocupantes: readonly Ocupante[]
  id: string
  actual: PiezaEnLaRejilla
  lado: keyof Tamano
}

// Crece de a una columna (o fila) mientras entra: el primer choque topa.
function crecer(
  { ocupantes, id, actual, lado }: Crecida,
  desde: Tamano,
  hasta: number,
): { tamano: Tamano; tope: Tope | null } {
  let tamano = desde
  for (let n = desde[lado] + 1; n <= hasta; n++) {
    const probado = { ...tamano, [lado]: n }
    const libre = lugarLibre(ocupantes, id, { posicion: actual.posicion, ...probado })
    if (!libre.ok) {
      const tope: Tope =
        libre.motivo === 'pisa'
          ? { lado, motivo: 'pisa', con: libre.con }
          : { lado, motivo: 'borde' }
      return { tamano, tope }
    }
    tamano = probado
  }
  return { tamano, tope: null }
}

// El tamaño que entra de lo que se pide para la pieza `id` (achicar siempre entra): primero el ancho, después el alto, hasta `altoMaximo` filas. Nulo si la
// pieza no está.
export function tamanoQueEntra(
  ocupantes: readonly Ocupante[],
  id: string,
  deseado: Partial<Tamano>,
  altoMaximo: number,
): { tamano: Tamano; tope: Tope | null } | null {
  const actual = lugarDe(ocupantes, id)
  if (actual === null) return null
  const ancho = acotar(deseado.ancho ?? actual.ancho, COLUMNAS_DE_LA_REJILLA)
  const alto = acotar(deseado.alto ?? actual.alto, altoMaximo)
  const pedidoMaximo: Tope | null =
    (deseado.alto ?? 0) > altoMaximo ? { lado: 'alto', motivo: 'maximo' } : null
  const base = { ancho: Math.min(ancho, actual.ancho), alto: Math.min(alto, actual.alto) }
  const a = crecer({ ocupantes, id, actual, lado: 'ancho' }, base, ancho)
  const b = crecer({ ocupantes, id, actual, lado: 'alto' }, a.tamano, alto)
  return { tamano: b.tamano, tope: a.tope ?? b.tope ?? pedidoMaximo }
}

export const PASO_DE_CADA_DIRECCION: Readonly<Record<Direccion, Posicion>> = {
  izquierda: { columna: -1, fila: 0 },
  derecha: { columna: 1, fila: 0 },
  arriba: { columna: 0, fila: -1 },
  abajo: { columna: 0, fila: 1 },
}

export type Paso =
  | { ok: true; posicion: Posicion }
  | { ok: false; motivo: 'extremo' | 'no_esta' }
  | { ok: false; motivo: 'se_sale'; destino: Posicion }
  | { ok: false; motivo: 'pisa'; con: string }

// Alt+flechas: una celda en esa dirección; contra la primera columna o fila, el extremo; si está ocupada o la pieza se sale, no se mueve.
export function pasoDeTeclado(
  ocupantes: readonly Ocupante[],
  id: string,
  direccion: Direccion,
): Paso {
  const actual = lugarDe(ocupantes, id)
  if (actual === null) return { ok: false, motivo: 'no_esta' }
  const paso = PASO_DE_CADA_DIRECCION[direccion]
  const destino = {
    columna: actual.posicion.columna + paso.columna,
    fila: actual.posicion.fila + paso.fila,
  }
  if (destino.columna < 1 || destino.fila < 1) return { ok: false, motivo: 'extremo' }
  const libre = lugarLibre(ocupantes, id, { ...actual, posicion: destino })
  if (libre.ok) return { ok: true, posicion: destino }
  return libre.motivo === 'pisa' ? libre : { ok: false, motivo: 'se_sale', destino }
}

// Una opción de un campo del lugar: su valor y, si no entra, por qué («se pisa con «Notas»», «se sale de las 12 columnas»).
export type OpcionDelLugar = { valor: number; motivo: string | null }
export type OpcionesDelLugar = Record<'columna' | 'fila' | 'ancho' | 'alto', OpcionDelLugar[]>

export const motivoDeSeSale = (lado: 'columnas' | 'filas'): string =>
  lado === 'columnas'
    ? `se sale de las ${String(COLUMNAS_DE_LA_REJILLA)} columnas`
    : `se sale de las ${String(FILAS_DE_LA_REJILLA)} filas`

const rango = (desde: number, hasta: number) =>
  Array.from({ length: Math.max(0, hasta - desde + 1) }, (_, i) => desde + i)

// Lo que ofrece cada campo del lugar de la pieza `id`: cada valor con el resto como está, y el que no entra con su motivo. Las filas llegan hasta la
// siguiente a la última ocupada; el alto, hasta `altoMaximo`. Nulo si la pieza no está.
export function opcionesDelLugar(
  ocupantes: readonly Ocupante[],
  id: string,
  nombrar: (id: string) => string,
  altoMaximo: number,
): OpcionesDelLugar | null {
  const actual = lugarDe(ocupantes, id)
  if (actual === null) return null
  const { posicion } = actual
  const opcion = (valor: number, cambio: Partial<PiezaEnLaRejilla>, lado: 'columnas' | 'filas') => {
    const libre = lugarLibre(ocupantes, id, { ...actual, ...cambio })
    if (libre.ok) return { valor, motivo: null }
    return {
      valor,
      motivo: libre.motivo === 'pisa' ? `se pisa con ${nombrar(libre.con)}` : motivoDeSeSale(lado),
    }
  }
  const ultima = ultimaFila(ocupantes.map((o) => o.lugar))
  const filas = Math.min(FILAS_DE_LA_REJILLA, Math.max(ultima + 1, posicion.fila))
  return {
    columna: rango(1, COLUMNAS_DE_LA_REJILLA).map((c) =>
      opcion(c, { posicion: { ...posicion, columna: c } }, 'columnas'),
    ),
    fila: rango(1, filas).map((f) => opcion(f, { posicion: { ...posicion, fila: f } }, 'filas')),
    ancho: rango(1, COLUMNAS_DE_LA_REJILLA).map((a) => opcion(a, { ancho: a }, 'columnas')),
    alto: rango(1, altoMaximo).map((a) => opcion(a, { alto: a }, 'filas')),
  }
}

// Los textos de mover y cambiar el tamaño en una rejilla libre de una sola capa (docs/UX.md › «Cotización: hoja (estados propios)»: los mismos que la hoja):
// lo que dice la marca de lo que se arrastra, lo que se anuncia al mover o al cambiar el tamaño y por qué no cambió. `nombre` y `nombrar()` devuelven el
// nombre ya con sus comillas («Contacto»). Puras.
import type { Paso, Tope } from './lugar'
import {
  COLUMNAS_DE_LA_REJILLA,
  FILAS_DE_LA_REJILLA,
  type Direccion,
  type Posicion,
  type Tamano,
} from './rejilla'

export const EN_LA_VISTA_APILADA =
  'En esta vista las piezas se apilan: elige una vista más ancha para acomodarlas.'
export const EN_LA_VISTA_APILADA_NO_CAMBIA =
  'En esta vista las piezas se apilan: elige una vista más ancha para cambiar su tamaño.'
export const LA_ULTIMA_FILA = `Fila ${String(FILAS_DE_LA_REJILLA)} es la última.`

export const enColumnas = (n: number): string => (n === 1 ? '1 columna' : `${String(n)} columnas`)
export const enFilas = (n: number): string => (n === 1 ? '1 fila' : `${String(n)} filas`)

const conMayuscula = (t: string) => `${t.charAt(0).toUpperCase()}${t.slice(1)}`

// La marca de un lugar libre: «Columna 7, fila 2».
export const textoDelLugar = (posicion: Posicion): string =>
  `Columna ${String(posicion.columna)}, fila ${String(posicion.fila)}`

export const ahiEsta = (nombre: string): string => `Ahí está ${nombre}.`

// Una pieza que no entra en `destino`: por el ancho («No entra: «Notas» mide 6 columnas y desde la 9 quedan 4.») o por la última fila.
export function noEntra(nombre: string, destino: Posicion, tamano: Tamano): string {
  if (destino.columna + tamano.ancho - 1 <= COLUMNAS_DE_LA_REJILLA) return LA_ULTIMA_FILA
  const quedan = Math.max(0, COLUMNAS_DE_LA_REJILLA - destino.columna + 1)
  const resto = quedan === 1 ? 'queda 1' : `quedan ${String(quedan)}`
  return `No entra: ${nombre} mide ${String(tamano.ancho)} columnas y desde la ${String(destino.columna)} ${resto}.`
}

// «Moviste «Contacto» a la columna 7, fila 2.»
export const anuncioDeLaMovida = (nombre: string, posicion: Posicion): string =>
  `Moviste ${nombre} a la columna ${String(posicion.columna)}, fila ${String(posicion.fila)}.`

// La pieza de la que se habla: su nombre ya con comillas, su tamaño y cómo se nombra a las demás por su id.
export type PiezaDelTexto = { nombre: string; tamano: Tamano; nombrar: (id: string) => string }

// Por qué no se movió un paso de Alt+flechas (`direccion`) o un soltar: «No se movió: ahí está «Notas».», lo que no entra o el extremo. Nulo si la pieza ya
// no está.
export function porQueNoSeMovio(
  { nombre, tamano, nombrar }: PiezaDelTexto,
  paso: Exclude<Paso, { ok: true }>,
  direccion?: Direccion,
): string | null {
  switch (paso.motivo) {
    case 'pisa':
      return `No se movió: ahí está ${nombrar(paso.con)}.`
    case 'se_sale':
      return noEntra(nombre, paso.destino, tamano)
    case 'extremo':
      return direccion === 'izquierda'
        ? 'Ya está en la primera columna.'
        : 'Ya está en la primera fila.'
    case 'no_esta':
      return null
    default: {
      const _: never = paso
      return _
    }
  }
}

// «Contacto» mide 6 columnas y 2 filas.
export const textoDelTamano = (nombre: string, t: Tamano): string =>
  `${conMayuscula(nombre)} mide ${enColumnas(t.ancho)} y ${enFilas(t.alto)}.`

// Por qué no cambió el tamaño: la vecina con la que se topa, el borde de la rejilla, el tope de filas o ya en lo mínimo.
export function porQueNoCambio(
  { tamano: actual, nombrar }: Omit<PiezaDelTexto, 'nombre'>,
  tope: Tope | null,
  lado: keyof Tamano,
  altoMaximo: number,
): string {
  if (tope?.motivo === 'pisa') {
    return `No crece: ${nombrar(tope.con)} está ${tope.lado === 'ancho' ? 'al lado' : 'debajo'}.`
  }
  if (tope?.motivo === 'borde') {
    return tope.lado === 'ancho'
      ? `Ya ocupa hasta la columna ${String(COLUMNAS_DE_LA_REJILLA)}.`
      : LA_ULTIMA_FILA
  }
  if (tope?.motivo === 'maximo') return `Ya mide ${enFilas(altoMaximo)}.`
  return `Ya mide ${lado === 'ancho' ? enColumnas(actual.ancho) : enFilas(actual.alto)}.`
}

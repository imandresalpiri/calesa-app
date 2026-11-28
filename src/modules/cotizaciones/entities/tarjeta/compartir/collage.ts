// El collage de «Fotos del vehículo»: las marcadas, en el orden en que se marcaron, en una sola imagen. El acomodo sale de cuántas: 2, 3, 4, 6
// o 9; con otra cantidad, el de la menor más cercana (5 usa 4; 7 y 8, 6; más de 9, 9) y se avisa cuántas usa. Cada celda se recorta tipo
// cover (`armarElCollage()` de infra), con la misma separación entre fotos y contra el borde, sobre fondo blanco.
import type { Medidas } from './area-de-compartir'

// Los formatos del collage: claves de `FORMATOS_DE_ARTE` de artes (sus medidas las pone la feature).
export const FORMATOS_DEL_COLLAGE = ['cuadrado', 'vertical', 'historia'] as const
export type FormatoDelCollage = (typeof FORMATOS_DEL_COLLAGE)[number]

export const ACOMODOS = [2, 3, 4, 6, 9] as const
export const SEPARACION_DEL_COLLAGE = 8

export const MOTIVO_COLLAGE_CORTO = 'Elige al menos 2 fotos para el collage.'
export const avisoDelCollage = (usa: number) => `El collage usa ${usa} fotos.`

// Una celda en fracciones del área sin bordes: `x`, `y`, `ancho` y `alto` entre 0 y 1.
export type Celda = { x: number; y: number; ancho: number; alto: number }
export type AcomodoDelCollage = { usa: number; celdas: Celda[] }

// Una grilla de `columnas` × `filas`, por filas.
function grilla(columnas: number, filas: number): Celda[] {
  const celdas: Celda[] = []
  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < columnas; c++) {
      celdas.push({ x: c / columnas, y: f / filas, ancho: 1 / columnas, alto: 1 / filas })
    }
  }
  return celdas
}

// Alto contra ancho desde el que el formato se trata como alto (Historia: 1920 / 1080).
const MUY_ALTO = 1.5

function celdasDe(usa: number, { ancho, alto }: Medidas): Celda[] {
  const vertical = alto > ancho
  switch (usa) {
    case 2:
      return vertical ? grilla(1, 2) : grilla(2, 1)
    case 3:
      return [
        { x: 0, y: 0, ancho: 1, alto: 0.5 },
        { x: 0, y: 0.5, ancho: 0.5, alto: 0.5 },
        { x: 0.5, y: 0.5, ancho: 0.5, alto: 0.5 },
      ]
    case 4:
      return grilla(2, 2)
    case 6:
      return alto / ancho >= MUY_ALTO ? grilla(2, 3) : grilla(3, 2)
    default:
      return grilla(3, 3)
  }
}

// Cuántas usa y dónde va cada una; nulo con menos de 2.
export function acomodoDelCollage(marcadas: number, formato: Medidas): AcomodoDelCollage | null {
  const usa = [...ACOMODOS].reverse().find((a) => a <= marcadas)
  return usa === undefined ? null : { usa, celdas: celdasDe(usa, formato) }
}

export type CeldaEnPixeles = { x: number; y: number; ancho: number; alto: number }

// Un borde de la celda en píxeles: el borde de afuera deja la separación entera; uno de adentro, la mitad de cada lado.
function borde(fraccion: number, largo: number, separacion: number, lado: 1 | -1): number {
  const util = largo - 2 * separacion
  const enElBorde = fraccion <= 0 || fraccion >= 1
  return separacion + fraccion * util + (enElBorde ? 0 : (lado * separacion) / 2)
}

// Las celdas del acomodo en píxeles enteros sobre un lienzo de `ancho` × `alto`.
export function celdasDelCollage(
  acomodo: AcomodoDelCollage,
  { ancho, alto }: Medidas,
  separacion = SEPARACION_DEL_COLLAGE,
): CeldaEnPixeles[] {
  return acomodo.celdas.map((c) => {
    const x0 = Math.round(borde(c.x, ancho, separacion, 1))
    const y0 = Math.round(borde(c.y, alto, separacion, 1))
    const x1 = Math.round(borde(c.x + c.ancho, ancho, separacion, -1))
    const y1 = Math.round(borde(c.y + c.alto, alto, separacion, -1))
    return { x: x0, y: y0, ancho: x1 - x0, alto: y1 - y0 }
  })
}

export type Recorte = { x: number; y: number; ancho: number; alto: number }

// Lo que se toma de una foto para llenar una celda sin deformarla (tipo cover): el centro de la foto con la proporción de la celda.
export function recorteQueCubre(foto: Medidas, celda: Medidas): Recorte {
  const escala = Math.max(celda.ancho / foto.ancho, celda.alto / foto.alto)
  const ancho = celda.ancho / escala
  const alto = celda.alto / escala
  return { x: (foto.ancho - ancho) / 2, y: (foto.alto - alto) / 2, ancho, alto }
}

import {
  celdaBajo,
  rectanguloDeLaMarca,
  type MarcaDibujada,
  type Punto,
} from '@/shared/lib/rejilla/geometria'
import type { Posicion } from '@/shared/lib/rejilla/rejilla'
import { medirLaRejilla, type RejillaMedida } from '@/shared/ui/rejilla/medir-la-rejilla'
import {
  EN_LA_VISTA_APILADA,
  type HojaDelTexto,
} from '../../../entities/diseno/anuncios-de-la-rejilla'
import { rejillaDeLaSeccion } from '../../../entities/diseno/lienzo-de-la-hoja'
import { filaSiguiente } from '../../../entities/diseno/lugar-en-la-rejilla'
import type { PiezaDeLaHoja } from '../../../entities/diseno/pieza-de-la-hoja'
import { marcaDeLaCaida, type Caida } from '../../../entities/diseno/soltar-en-la-rejilla'
import { espacioDelId } from './ids-del-lienzo'

export type { MarcaDibujada }

type EspacioConRejilla = Exclude<
  NonNullable<ReturnType<typeof espacioDelId>>,
  { espacio: 'avanzada' }
>

// Los dos grupos de filas de la sección donde se suelta, si tiene piezas arriba y abajo.
function gruposDe(hoja: HojaDelTexto, espacio: EspacioConRejilla) {
  if (espacio.espacio !== 'seccion') return null
  const seccion = hoja.diseno.secciones.find((s) => s.id === espacio.seccion)
  return seccion === undefined ? null : (rejillaDeLaSeccion(seccion).rejilla?.grupos ?? null)
}

// La celda bajo el punto: su posición en el diseño (la que se guarda y se anuncia) y la fila donde se dibuja, que es otra sólo con dos grupos. Soltar debajo de
// todo crea la fila siguiente a la última ocupada; más abajo, nada.
function celdaDe(
  hoja: HojaDelTexto,
  espacio: EspacioConRejilla,
  medida: RejillaMedida,
  punto: Punto,
): { posicion: Posicion; dibujada: number } {
  const filaMaxima = filaSiguiente(
    hoja.diseno,
    espacio.espacio === 'seccion'
      ? { tipo: 'seccion', seccion: espacio.seccion }
      : { tipo: 'principales' },
  )
  const grupos = gruposDe(hoja, espacio)
  const { columna, fila } = celdaBajo(
    medida.alPunto(punto.x, punto.y),
    medida.geometria,
    grupos?.ultimaDibujada ?? filaMaxima,
  )
  const delDiseno = grupos === null ? fila : Math.min(filaMaxima, grupos.filaDelDiseno(fila))
  return { posicion: { columna, fila: delDiseno }, dibujada: fila }
}

export type CaidaBajoElPunto = { caida: Caida | 'apilada'; marca: MarcaDibujada }

// Dónde caería `pieza` si se suelta con su punto en `punto` (de la pantalla) sobre el lugar `en`: la celda bajo el punto, medida en el navegador, y la marca
// con lo que pasaría. Nulo si ahí no va (el lienzo no dibuja nada y soltar no cambia nada). Con dos grupos de filas, la fila que se guarda y se anuncia es la
// del diseño y el recuadro va en la dibujada, bajo el puntero.
export function caidaBajoElPunto(
  hoja: HojaDelTexto,
  pieza: PiezaDeLaHoja,
  en: string,
  punto: Punto,
): CaidaBajoElPunto | null {
  const espacio = espacioDelId(en)
  if (espacio === null) return null
  if (espacio.espacio === 'avanzada') {
    const m = marcaDeLaCaida(hoja, pieza, espacio)
    return m === null
      ? null
      : { caida: espacio, marca: { en, estado: m.estado, texto: m.texto, recuadro: null } }
  }
  const medida = medirLaRejilla(en)
  if (medida === null) return null
  if (medida.apilada) {
    return {
      caida: 'apilada',
      marca: { en, estado: 'apilada', texto: EN_LA_VISTA_APILADA, recuadro: null },
    }
  }
  const { posicion, dibujada } = celdaDe(hoja, espacio, medida, punto)
  const caida: Caida = { ...espacio, posicion }
  const m = marcaDeLaCaida(hoja, pieza, caida)
  if (m === null) return null
  const recuadro =
    m.lugar === null
      ? null
      : rectanguloDeLaMarca(
          { ...m.lugar.posicion, fila: dibujada },
          m.lugar.tamano,
          medida.geometria,
        )
  return { caida, marca: { en, estado: m.estado, texto: m.texto, recuadro } }
}

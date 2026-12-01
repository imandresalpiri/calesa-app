import { EN_LA_VISTA_APILADA, ahiEsta, noEntra, textoDelLugar } from '@/shared/lib/rejilla/anuncios'
import {
  celdaBajo,
  rectanguloDeLaMarca,
  type MarcaDibujada,
  type Punto,
} from '@/shared/lib/rejilla/geometria'
import { lugarLibre } from '@/shared/lib/rejilla/lugar'
import { ultimaFila, type Posicion } from '@/shared/lib/rejilla/rejilla'
import { medirLaRejilla } from '@/shared/ui/rejilla/medir-la-rejilla'
import { lugarDeLaTarjeta, type AcomodoDelAlta } from '../../../entities/acomodo-del-alta'
import type { DestinoDelCampo } from '../../../entities/edicion-de-los-campos'
import { ocupantesDelAcomodo, type NombresDelAcomodo } from '../../../entities/edicion-del-acomodo'

// Los lugares del arrastre: la rejilla de las tarjetas (recibe una tarjeta) y cada tarjeta (recibe un control).
export const REJILLA_DEL_ACOMODO = 'rejilla-del-acomodo'
const EN_LA_TARJETA = 'en-'
export const idDeLaTarjetaQueRecibe = (tarjeta: string): string => `${EN_LA_TARJETA}${tarjeta}`
const tarjetaQueRecibe = (id: string): string | null =>
  id.startsWith(EN_LA_TARJETA) ? id.slice(EN_LA_TARJETA.length) : null

// La clase de lo que se arrastra y de lo que cada lugar recibe.
export type ClaseDelArrastre = 'tarjeta' | 'campo'
export type DatosDeLoQueSeArrastra = { clase: ClaseDelArrastre }
export type DatosDeDondeCae = { acepta: ClaseDelArrastre }

// Lo que pasa al soltar: la tarjeta a una celda, el control a un lugar de una tarjeta, o nada (la vista apila: se anuncia).
export type Caida =
  | { tipo: 'tarjeta'; id: string; posicion: Posicion }
  | { tipo: 'campo'; clave: string; destino: DestinoDelCampo }
  | { tipo: 'apilada' }

export type CaidaConMarca = { caida: Caida | null; marca: MarcaDibujada }

// Dónde caería la tarjeta `id` con su esquina en `punto` (de la pantalla): la celda bajo el punto, medida en el navegador, y la marca con lo que pasaría.
// Soltar debajo de todo usa la fila siguiente a la última ocupada; más abajo, esa misma.
export function caidaDeLaTarjeta(
  a: AcomodoDelAlta,
  nombres: NombresDelAcomodo,
  id: string,
  punto: Punto,
): CaidaConMarca | null {
  const t = a.tarjetas.find((x) => x.id === id)
  const medida = medirLaRejilla(REJILLA_DEL_ACOMODO)
  if (t === undefined || medida === null) return null
  const en = REJILLA_DEL_ACOMODO
  if (medida.apilada) {
    return {
      caida: { tipo: 'apilada' },
      marca: { en, estado: 'apilada', texto: EN_LA_VISTA_APILADA, recuadro: null },
    }
  }
  const ocupantes = ocupantesDelAcomodo(a)
  const filaMaxima = ultimaFila(ocupantes.map((o) => o.lugar)) + 1
  const posicion = celdaBajo(medida.alPunto(punto.x, punto.y), medida.geometria, filaMaxima)
  const tamano = { ancho: t.ancho, alto: t.alto }
  const recuadro = rectanguloDeLaMarca(posicion, tamano, medida.geometria)
  const libre = lugarLibre(ocupantes, id, { ...lugarDeLaTarjeta(t), posicion })
  if (libre.ok) {
    return {
      caida: { tipo: 'tarjeta', id, posicion },
      marca: { en, estado: 'libre', texto: textoDelLugar(posicion), recuadro },
    }
  }
  const texto =
    libre.motivo === 'pisa'
      ? ahiEsta(nombres.tarjeta(libre.con))
      : noEntra(nombres.tarjeta(id), posicion, tamano)
  return { caida: null, marca: { en, estado: libre.motivo, texto, recuadro } }
}

type Caja = { top: number; bottom: number; left: number; right: number }

// En qué lugar de una lista en flujo (una sub-rejilla que se llena en orden de lectura) cae un punto: antes del primer control que está más abajo, o en
// su misma fila y más a la derecha que el punto. Cuenta sin el que se arrastra.
export function indiceBajoElPunto(cajas: readonly Caja[], punto: Punto): number {
  const i = cajas.findIndex(
    (c) => punto.y < c.top || (punto.y < c.bottom && punto.x < (c.left + c.right) / 2),
  )
  return i === -1 ? cajas.length : i
}

// Dónde caería el control `clave` sobre la tarjeta del lugar `en`: el lugar entre sus controles bajo el punto, y la marca sobre toda la tarjeta («Antes de
// «Correo»», «Al final de «Contacto»»).
export function caidaDelCampo(
  a: AcomodoDelAlta,
  nombres: NombresDelAcomodo,
  { clave, en }: { clave: string; en: string },
  punto: Punto,
): CaidaConMarca | null {
  const tarjeta = tarjetaQueRecibe(en)
  const t = a.tarjetas.find((x) => x.id === tarjeta)
  if (tarjeta === null || t === undefined) return null
  const lienzo = document.querySelector('[data-lienzo-del-acomodo]')
  const nodos = Array.from(
    lienzo?.querySelectorAll<HTMLElement>(
      `[data-tarjeta-del-alta="${CSS.escape(tarjeta)}"] [data-control-del-alta]`,
    ) ?? [],
  ).filter((n) => n.dataset['controlDelAlta'] !== clave)
  const indice = indiceBajoElPunto(
    nodos.map((n) => n.getBoundingClientRect()),
    punto,
  )
  const antes = nodos[indice]?.dataset['controlDelAlta']
  const texto =
    antes === undefined
      ? `Al final de ${nombres.tarjeta(tarjeta)}`
      : `Antes de ${nombres.campo(antes)}`
  return {
    caida: { tipo: 'campo', clave, destino: { tarjeta, indice } },
    marca: { en, estado: 'libre', texto, recuadro: null },
  }
}

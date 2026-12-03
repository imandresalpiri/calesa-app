import { EN_LA_VISTA_APILADA, ahiEsta, noEntra, textoDelLugar } from '@/shared/lib/rejilla/anuncios'
import {
  celdaBajo,
  rectanguloDeLaMarca,
  type MarcaDibujada,
  type Punto,
} from '@/shared/lib/rejilla/geometria'
import { lugarLibre } from '@/shared/lib/rejilla/lugar'
import type { Alineacion } from '@/shared/lib/rejilla/grupos'
import { ultimaFila, type Posicion } from '@/shared/lib/rejilla/rejilla'
import { medirLaRejilla, type RejillaMedida } from '@/shared/ui/rejilla/medir-la-rejilla'
import {
  alineacionDeLaTarjeta,
  alineacionDelCampo,
  gruposDeLasTarjetas,
} from '@/shared/lib/acomodo/alineacion'
import { lugarDeLaTarjeta, type AcomodoDelAlta } from '@/shared/lib/acomodo/forma'
import { dondeEstaElCampo, type DestinoDelCampo } from '@/shared/lib/acomodo/edicion-de-los-campos'
import { ocupantesDelAcomodo, type NombresDelAcomodo } from '@/shared/lib/acomodo/edicion'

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

// La celda bajo el punto: su posición en el diseño (la que se guarda y se anuncia) y la fila donde se dibuja, que es otra sólo con tarjetas arriba y abajo. El
// lienzo las dibuja todas, también las vacías. Soltar debajo de todo usa la fila siguiente a la última ocupada; más abajo, esa misma.
function celdaDe(
  a: AcomodoDelAlta,
  medida: RejillaMedida,
  punto: Punto,
): { posicion: Posicion; dibujada: number } {
  const grupos = gruposDeLasTarjetas(
    a.tarjetas.map((t) => ({ lugar: lugarDeLaTarjeta(t), alineacion: alineacionDeLaTarjeta(t) })),
  )
  const filaMaxima = ultimaFila(a.tarjetas.map(lugarDeLaTarjeta)) + 1
  const { columna, fila } = celdaBajo(
    medida.alPunto(punto.x, punto.y),
    medida.geometria,
    grupos === null ? filaMaxima : grupos.ultimaDibujada + 1,
  )
  const delDiseno = grupos === null ? fila : Math.min(filaMaxima, grupos.filaDelDiseno(fila))
  return { posicion: { columna, fila: delDiseno }, dibujada: fila }
}

// Dónde caería la tarjeta `id` con su esquina en `punto` (de la pantalla): la celda bajo el punto, medida en el navegador, y la marca con lo que pasaría
// (su recuadro, en la fila dibujada: bajo el puntero).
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
  const { posicion, dibujada } = celdaDe(a, medida, punto)
  const tamano = { ancho: t.ancho, alto: t.alto }
  const recuadro = rectanguloDeLaMarca({ ...posicion, fila: dibujada }, tamano, medida.geometria)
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

// «Al final de «Contacto»» o, si ahí también hay del otro lado, «Al final de los que van arriba en «Contacto»».
const alFinalDe = (tarjeta: string, lado: Alineacion, hayDelOtro: boolean) =>
  hayDelOtro ? `Al final de los que van ${lado} en ${tarjeta}` : `Al final de ${tarjeta}`

// Dónde caería el control `clave` sobre la tarjeta del lugar `en`: su lugar bajo el punto entre los controles del lado que tendría ahí (el suyo o el de por
// defecto de esa tarjeta: moverlo no lo cambia de lado), y la marca sobre toda la tarjeta («Antes de «Correo»», «Al final de «Contacto»»).
export function caidaDelCampo(
  a: AcomodoDelAlta,
  nombres: NombresDelAcomodo,
  { clave, en }: { clave: string; en: string },
  punto: Punto,
): CaidaConMarca | null {
  const tarjeta = tarjetaQueRecibe(en)
  const t = a.tarjetas.find((x) => x.id === tarjeta)
  const campo = dondeEstaElCampo(a, clave)?.tarjeta.campos.find((c) => c.clave === clave)
  if (tarjeta === null || t === undefined || campo === undefined) return null
  const lado = alineacionDelCampo(campo, t)
  const otros = t.campos.filter((c) => c.clave !== clave)
  const deSuLado = new Set(
    otros.filter((c) => alineacionDelCampo(c, t) === lado).map((c) => c.clave),
  )
  const lienzo = document.querySelector('[data-lienzo-del-acomodo]')
  const nodos = Array.from(
    lienzo?.querySelectorAll<HTMLElement>(
      `[data-tarjeta-del-alta="${CSS.escape(tarjeta)}"] [data-control-del-alta]`,
    ) ?? [],
  ).filter((n) => deSuLado.has(n.dataset['controlDelAlta'] ?? ''))
  const bajo = indiceBajoElPunto(
    nodos.map((n) => n.getBoundingClientRect()),
    punto,
  )
  const antes = nodos[bajo]?.dataset['controlDelAlta']
  const texto =
    antes === undefined
      ? alFinalDe(nombres.tarjeta(tarjeta), lado, deSuLado.size < otros.length)
      : `Antes de ${nombres.campo(antes)}`
  // El lugar entre los de su lado, dicho como lugar en la lista entera de la tarjeta.
  const indice = antes === undefined ? otros.length : otros.findIndex((c) => c.clave === antes)
  return {
    caida: { tipo: 'campo', clave, destino: { tarjeta, indice } },
    marca: { en, estado: 'libre', texto, recuadro: null },
  }
}

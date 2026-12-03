// De qué lado va cada tarjeta y cada control de un acomodo del alta (docs/GLOSARIO.md › «Acomodo del alta»), como la hoja de cotizar. La tarjeta sigue al
// formulario, que va arriba; un control sigue a su tarjeta (`alineacion_campos`, de fábrica arriba). Con piezas de los dos lados hay dos grupos: las de
// arriba primero, en el DOM y al apilarse. Un valor que no se conoce se dibuja como si no estuviera (lo rechaza `validarElAcomodo()`). Puras.
import {
  enOrdenDeLosGrupos,
  gruposDeLasFilas,
  type Alineacion,
  type GruposDeFilas,
} from '@/shared/lib/rejilla/grupos'
import type { PiezaEnLaRejilla } from '@/shared/lib/rejilla/rejilla'
import type { AcomodoDelAlta, CampoDelAcomodo, PiezaDelAcomodo, TarjetaDelAcomodo } from './forma'

const ARRIBA_Y_ABAJO = ['arriba', 'abajo'] as const

export const esAlineacion = (valor: string | undefined): valor is Alineacion =>
  valor === 'arriba' || valor === 'abajo'

const ladoO = (valor: string | undefined, deSuContenedor: Alineacion): Alineacion =>
  esAlineacion(valor) ? valor : deSuContenedor

export const alineacionDeLaTarjeta = (t: TarjetaDelAcomodo): Alineacion =>
  ladoO(t.alineacion, 'arriba')

// La de sus controles que no dicen la propia.
export const alineacionDeLosCampos = (t: TarjetaDelAcomodo): Alineacion =>
  ladoO(t.alineacion_campos, 'arriba')

export const alineacionDelCampo = (c: CampoDelAcomodo, t: TarjetaDelAcomodo): Alineacion =>
  ladoO(c.alineacion, alineacionDeLosCampos(t))

// El «Va» que dice la propia pieza; nulo si sigue a su contenedor (o dice uno que no se conoce).
export function vaPropio(a: AcomodoDelAlta, pieza: PiezaDelAcomodo): Alineacion | null {
  const dicho =
    pieza.tipo === 'tarjeta'
      ? a.tarjetas.find((t) => t.id === pieza.id)
      : a.tarjetas.flatMap((t) => t.campos).find((c) => c.clave === pieza.clave)
  return esAlineacion(dicho?.alineacion) ? dicho.alineacion : null
}

export const ELIGE_ARRIBA_O_ABAJO = 'Elige arriba o abajo.'

// Lo que dice el inspector bajo un lado que no se conoce (guardarlo se rechaza); sin dato o con uno de los dos, nada.
export const errorDelLado = (valor: string | undefined): string | undefined =>
  valor === undefined || esAlineacion(valor) ? undefined : ELIGE_ARRIBA_O_ABAJO

// Los controles de una tarjeta como se leen: los de arriba y después los de abajo, cada grupo en el orden de `campos`.
export const camposEnSuOrden = (t: TarjetaDelAcomodo): CampoDelAcomodo[] =>
  ARRIBA_Y_ABAJO.flatMap((lado) => t.campos.filter((c) => alineacionDelCampo(c, t) === lado))

export const tarjetasEnSuOrden = (tarjetas: readonly TarjetaDelAcomodo[]): TarjetaDelAcomodo[] =>
  enOrdenDeLosGrupos(tarjetas, (t) => ({ columna: t.columna, fila: t.fila }), alineacionDeLaTarjeta)

// Lo que hace falta de una tarjeta para dibujarla en la rejilla (una `TarjetaColocada` lo es).
export type TarjetaConLado = { lugar: PiezaEnLaRejilla; alineacion: Alineacion }

// Los dos grupos de filas de las tarjetas que se dibujan; nulo si todas van del mismo lado.
export const gruposDeLasTarjetas = (tarjetas: readonly TarjetaConLado[]): GruposDeFilas | null =>
  gruposDeLasFilas(tarjetas.map((t) => ({ ...t.lugar, alineacion: t.alineacion })))

// Dónde se dibuja una tarjeta: con dos grupos, su fila es otra (la del diseño es la que se guarda, se elige y se anuncia).
export const lugarDibujado = (
  { lugar, alineacion }: TarjetaConLado,
  grupos: GruposDeFilas | null,
): PiezaEnLaRejilla =>
  grupos === null
    ? lugar
    : {
        ...lugar,
        posicion: {
          columna: lugar.posicion.columna,
          fila: grupos.filaDibujada(lugar.posicion.fila, alineacion),
        },
      }

// De qué lado van los controles de una tarjeta: lo que le sobra queda del otro o, con dos grupos, en medio. Sin controles, arriba.
export type RepartoDeLaTarjeta = Alineacion | 'dos_grupos'

export function repartoDe(controles: readonly { alineacion: Alineacion }[]): RepartoDeLaTarjeta {
  const hay = (lado: Alineacion) => controles.some((c) => c.alineacion === lado)
  if (!hay('abajo')) return 'arriba'
  return hay('arriba') ? 'dos_grupos' : 'abajo'
}

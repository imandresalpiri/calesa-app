// La pista de etapas de la tarjeta de un lead (`/leads` › Tarjetas, docs/UX.md): la oportunidad abierta del lead —la del embudo por defecto o, si no
// hay, la más reciente— como los puntos de las etapas de su embudo, con la actual destacada. Quien puede la mueve arrastrando el punto, con el teclado
// o con «Mover a…». Llega en la misma lectura de la página (`leads_de_la_pagina()`); acá sólo se decide qué se dibuja y si se puede mover. Cero I/O.
import type { EtapaGuardada } from './embudo'
import { etapaVecina } from './tablero-del-lead'

// La oportunidad de la pista, como la trae la base. Los nombres van para que la fila diga algo aunque no estén las etapas del embudo.
export type PistaDeLaTarjeta = {
  id: string
  titulo: string
  embudoId: string
  embudoNombre: string
  etapaId: string
  etapaNombre: string
}

// Hasta cuántas etapas se dibujan todas; con más, la primera, la anterior, la actual, la siguiente y la última, con «…» entre medio.
export const MAXIMO_DE_PUNTOS = 7

// Hasta cuántos embudos más se dicen: «+9+ embudos» (un número que se muestra nunca es un total exacto).
export const TOPE_DE_OTROS_EMBUDOS = 9

export type PuntoDeLaPista =
  | { tipo: 'etapa'; etapa: EtapaGuardada; actual: boolean; elegida: boolean }
  | { tipo: 'salto'; clave: string }

// Los puntos que se dibujan, en orden. `elegidaId` es la que el teclado eligió: si quedaba oculta, se suma (un punto más, en la misma fila).
export function puntosDeLaPista(
  etapas: readonly EtapaGuardada[],
  actualId: string,
  elegidaId: string | null,
): PuntoDeLaPista[] {
  const actual = etapas.findIndex((e) => e.id === actualId)
  const elegida = elegidaId === null ? -1 : etapas.findIndex((e) => e.id === elegidaId)
  const visibles = new Set<number>()
  if (etapas.length <= MAXIMO_DE_PUNTOS) {
    etapas.forEach((_, i) => visibles.add(i))
  } else {
    for (const i of [0, actual - 1, actual, actual + 1, etapas.length - 1, elegida]) {
      if (i >= 0 && i < etapas.length) {
        visibles.add(i)
      }
    }
  }
  const orden = [...visibles].sort((a, b) => a - b)
  const puntos: PuntoDeLaPista[] = []
  orden.forEach((i, k) => {
    const anterior = orden[k - 1]
    if (anterior !== undefined && i - anterior > 1) {
      puntos.push({ tipo: 'salto', clave: `salto-${String(anterior)}-${String(i)}` })
    }
    const etapa = etapas[i]
    if (etapa) {
      puntos.push({ tipo: 'etapa', etapa, actual: i === actual, elegida: i === elegida })
    }
  })
  return puntos
}

// El punto más cercano a la x del puntero entre los centros de los que se ven (en px, en orden). -1 si no hay ninguno.
export function etapaMasCercana(centros: readonly number[], x: number): number {
  let mejor = -1
  let distancia = Number.POSITIVE_INFINITY
  centros.forEach((centro, i) => {
    const d = Math.abs(centro - x)
    if (d < distancia) {
      distancia = d
      mejor = i
    }
  })
  return mejor
}

// La etapa a la que va el teclado con una flecha desde `desdeId` (todas, también las que no se ven); nada en el borde.
export function etapaVecinaDeLaPista(
  etapas: readonly EtapaGuardada[],
  desdeId: string,
  paso: 1 | -1,
): EtapaGuardada | null {
  return etapaVecina(etapas, desdeId, paso)
}

export const MOTIVO_FUERA_DE_LA_CARTERA = 'Para moverla, el lead tiene que estar en tu cartera.'
export const MOTIVO_SIN_PERMISO = 'Necesitas permiso para editar leads.'
export const MOTIVO_SIN_ETAPAS = 'No pudimos leer las etapas de este embudo.'
export const MOTIVO_UNA_ETAPA = 'Este embudo tiene una sola etapa.'

// Por qué la pista va de sólo lectura (sin manija, el motivo en `title`); nulo = se mueve. Lo mismo que la base: cartera y `leads.editar`
// (`_oportunidad_mia`, 42501), que lo vuelve a decidir. `etapas` nulas = no se leyeron.
export function motivoParaNoMoverLaPista({
  enCartera,
  puedeEditar,
  etapas,
}: {
  enCartera: boolean
  puedeEditar: boolean
  etapas: readonly EtapaGuardada[] | null
}): string | null {
  if (!enCartera) {
    return MOTIVO_FUERA_DE_LA_CARTERA
  }
  if (!puedeEditar) {
    return MOTIVO_SIN_PERMISO
  }
  if (etapas === null) {
    return MOTIVO_SIN_ETAPAS
  }
  return etapas.length < 2 ? MOTIVO_UNA_ETAPA : null
}

// En cuántos embudos más tiene una abierta, además del de la pista.
export function otrosEmbudos(embudosConAbierta: number, pista: PistaDeLaTarjeta | null): number {
  return Math.max(0, embudosConAbierta - (pista === null ? 0 : 1))
}

// «+1 embudo», «+3 embudos», «+9+ embudos»; nada sin otros.
export function textoDeOtrosEmbudos(n: number): string | null {
  if (n <= 0) {
    return null
  }
  if (n === 1) {
    return '+1 embudo'
  }
  return n > TOPE_DE_OTROS_EMBUDOS
    ? `+${String(TOPE_DE_OTROS_EMBUDOS)}+ embudos`
    : `+${String(n)} embudos`
}

// El nombre accesible de un punto: «Cotizado» o «Cotizado, etapa actual».
export function nombreDelPunto(etapa: Pick<EtapaGuardada, 'nombre'>, actual: boolean): string {
  return actual ? `${etapa.nombre}, etapa actual` : etapa.nombre
}

// La pista tras moverla a `etapa` (lo que se ve al instante, antes de la respuesta).
export function pistaEnLaEtapa(
  pista: PistaDeLaTarjeta,
  etapa: Pick<EtapaGuardada, 'id' | 'nombre'>,
): PistaDeLaTarjeta {
  return { ...pista, etapaId: etapa.id, etapaNombre: etapa.nombre }
}

// Lo que se anuncia (y dice el toast) al moverla, al elegir con el teclado y al cancelar.
export const textoDeMovida = (titulo: string, etapa: string) => `«${titulo}» pasó a «${etapa}».`
export const textoDeElegida = (etapa: string) => `Elegiste «${etapa}».`
export const textoDeCancelada = (titulo: string, etapa: string) =>
  `Se canceló: «${titulo}» sigue en «${etapa}».`
export const INSTRUCCIONES_DE_LA_PISTA =
  'Para moverla, elige con las flechas y pulsa Enter. Esc cancela.'

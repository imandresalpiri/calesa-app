'use client'

import { useCallback, useState, type FocusEvent } from 'react'
import type { CampoDeLaHoja, CeldaElegida } from '../../../entities/cotizador/destino-de-la-cifra'

export const ATRIBUTO_DE_CELDA = 'data-celda-de-la-hoja'

const CAMPOS: ReadonlySet<string> = new Set([
  'descripcion',
  'cantidad',
  'costo',
  'logistica',
  'caja',
])

function leerCelda(valor: string): CeldaElegida {
  const corte = valor.lastIndexOf(':')
  const campo = valor.slice(corte + 1)
  if (corte <= 0 || !CAMPOS.has(campo)) return null
  return { lineaId: valor.slice(0, corte), campo: campo as CampoDeLaHoja }
}

function esCampoDeTexto(el: Element): boolean {
  return (
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLInputElement ||
    el instanceof HTMLSelectElement
  )
}

/** El `data-celda-de-la-hoja` de una celda: `<línea>:<campo>`. */
export function celdaDeLaHoja(lineaId: string, campo: CampoDeLaHoja) {
  return { [ATRIBUTO_DE_CELDA]: `${lineaId}:${campo}` }
}

// La celda elegida para la ayuda al cotizar: la última de la hoja que recibió el foco. Un `onFocus` en el `<form>` (React lo burbujea): dentro de una
// celda (también su botón, que es el valor de la `XCell`) la guarda; en un campo fuera de las celdas (las notas) guarda `otra`; en un botón fuera de las
// celdas (Ayuda, Guardar, Quitar) no cambia nada. El panel va fuera del `<form>`: tocar una cifra no la borra.
export function useCeldaElegida() {
  const [celda, setCelda] = useState<CeldaElegida>(null)
  const alEnfocar = useCallback((evento: FocusEvent<HTMLElement>) => {
    const objetivo = evento.target
    const contenedor = objetivo.closest(`[${ATRIBUTO_DE_CELDA}]`)
    if (contenedor) {
      const leida = leerCelda(contenedor.getAttribute(ATRIBUTO_DE_CELDA) ?? '')
      if (leida !== null) setCelda(leida)
      return
    }
    if (esCampoDeTexto(objetivo)) setCelda('otra')
  }, [])
  return { celda, alEnfocar }
}

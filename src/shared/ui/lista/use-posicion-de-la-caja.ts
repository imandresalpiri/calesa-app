'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useLayoutEffect, useRef, type RefObject } from 'react'
import { cambioElCursor, claveDeLaLista } from '@/shared/lib/posicion-de-la-lista'

// Cuántas listas se recuerdan (la más vieja se olvida primero) y cuánto se intenta volver a una posición mientras llega el contenido. Los
// mismos que la ficha en dos columnas (`usePosicionDeLasColumnas`).
const LISTAS_RECORDADAS = 30
const REINTENTAR_MS = 4000

// Hasta dónde se desplazó la caja de cada lista visitada (por `claveDeLaLista`), mientras dure la sesión de la pestaña.
const recordadas = new Map<string, number>()

function recordar(clave: string, arriba: number) {
  recordadas.delete(clave)
  recordadas.set(clave, arriba)
  if (recordadas.size > LISTAS_RECORDADAS) {
    const vieja = recordadas.keys().next()
    if (!vieja.done) {
      recordadas.delete(vieja.value)
    }
  }
}

// Sólo cuando la caja se desplaza por dentro (en escritorio): en el celular y con el texto al 200 % se desplaza la página, como siempre.
function seDesplaza(area: HTMLElement): boolean {
  const { overflowY } = getComputedStyle(area)
  return overflowY === 'auto' || overflowY === 'scroll'
}

// Afuera del hook: lo que se mueve es el nodo del DOM, no la referencia que recibe.
function llevarA(area: HTMLElement, arriba: number) {
  area.scrollTop = arriba
}

const DE_LA_PERSONA = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

// Al volver a una lista (atrás desde una ficha, o la pantalla que se vuelve a mostrar), la caja recupera hasta dónde se había desplazado. Guarda
// al desplazar y repone al montar; mientras la lista llega o se acomoda (las fotos de las tarjetas) insiste unos segundos, salvo que la persona
// haga algo. Si la URL cambia con la lista montada: con otra página (otro cursor) la caja vuelve arriba, como lo hacía el enlace con la
// ventana; si no (se abrió un resumen, un filtro sin cursor), la posición sigue y queda recordada también para la URL nueva.
export function usePosicionDeLaCaja(area: RefObject<HTMLElement | null>) {
  const ruta = usePathname()
  const parametros = useSearchParams()
  const clave = claveDeLaLista(ruta, parametros)
  const antes = useRef<{ clave: string; parametros: string } | null>(null)
  useLayoutEffect(() => {
    const caja = area.current
    if (!caja) {
      return
    }
    const deAntes = antes.current
    antes.current = { clave, parametros: parametros.toString() }
    // Lo que falta reponer: lo recordado de esta URL, salvo que la lista ya estuviera montada con la misma página.
    let pendiente: number | undefined = recordadas.get(clave)
    if (deAntes !== null && deAntes.clave !== clave && seDesplaza(caja)) {
      if (cambioElCursor(new URLSearchParams(deAntes.parametros), parametros)) {
        llevarA(caja, pendiente ?? 0)
      } else {
        recordar(clave, caja.scrollTop)
      }
      pendiente = undefined
    }
    // Dónde quedó tras reponerla: lo que cambia sin que la persona haga nada (lo que llega o se acomoda) no es suyo.
    let vista: number | undefined
    const alDesplazar = () => {
      if (pendiente === undefined) {
        recordar(clave, caja.scrollTop)
      }
    }
    caja.addEventListener('scroll', alDesplazar, { passive: true })
    const reponer = () => {
      if (pendiente === undefined || !seDesplaza(caja)) {
        return
      }
      const hoy = caja.scrollTop
      // Si no está donde la dejé, ni en el tope al que la achicó un contenido más bajo, ni arriba, otro la movió: no se le pelea.
      const esLaSuya =
        vista === undefined ||
        hoy === vista ||
        hoy === 0 ||
        (hoy < vista && hoy >= caja.scrollHeight - caja.clientHeight - 1)
      if (!esLaSuya) {
        pendiente = undefined
        return
      }
      llevarA(caja, pendiente)
      vista = caja.scrollTop
    }
    reponer()
    let fin = 0
    const observador = new ResizeObserver(reponer)
    function soltar() {
      pendiente = undefined
      observador.disconnect()
      window.clearTimeout(fin)
      for (const evento of DE_LA_PERSONA) {
        window.removeEventListener(evento, soltar)
      }
    }
    if (pendiente !== undefined) {
      observador.observe(caja)
      for (const hijo of caja.children) {
        observador.observe(hijo)
      }
      fin = window.setTimeout(soltar, REINTENTAR_MS)
      for (const evento of DE_LA_PERSONA) {
        window.addEventListener(evento, soltar, { passive: true })
      }
    }
    return () => {
      caja.removeEventListener('scroll', alDesplazar)
      soltar()
    }
  }, [area, clave, parametros])
}

'use client'

import { useEffect, useState, type RefObject } from 'react'

// Dónde va la cabecera corrida: cuánto hay que bajarla desde su lugar para que quede en la línea (`linea`, píxeles desde arriba de la ventana)
// cuando el borde de arriba de la tabla ya pasó de ahí. Nunca más allá de la última fila: ahí se va con la tabla.
export function corridoDeLaCabecera(medidas: {
  linea: number
  arribaDeLaTabla: number
  altoDeLaTabla: number
  altoDeLaCabecera: number
  altoDeLaUltimaFila: number
}): number {
  const tope = medidas.altoDeLaTabla - medidas.altoDeLaCabecera - medidas.altoDeLaUltimaFila
  return Math.max(0, Math.min(medidas.linea - medidas.arribaDeLaTabla, tope))
}

export const VARIABLE_DE_LA_CABECERA = '--cabecera-corrida'

function partesDe(tarjeta: HTMLElement) {
  const contenedor = tarjeta.querySelector<HTMLElement>(':scope > [data-slot="table-container"]')
  const tabla = contenedor?.querySelector<HTMLTableElement>(':scope > table')
  return contenedor && tabla ? { contenedor, tabla } : null
}

function correr(tarjeta: HTMLElement, tabla: HTMLTableElement) {
  const filas = tabla.rows
  const corrido = corridoDeLaCabecera({
    // `scroll-margin-top` de la tarjeta (`LINEA_DE_LA_CABECERA`): la línea, ya resuelta a píxeles.
    linea: Number.parseFloat(getComputedStyle(tarjeta).scrollMarginTop) || 0,
    arribaDeLaTabla: tabla.getBoundingClientRect().top,
    altoDeLaTabla: tabla.offsetHeight,
    altoDeLaCabecera: tabla.tHead?.offsetHeight ?? 0,
    altoDeLaUltimaFila: filas[filas.length - 1]?.offsetHeight ?? 0,
  })
  tarjeta.style.setProperty(VARIABLE_DE_LA_CABECERA, `${String(Math.round(corrido))}px`)
}

// La cabecera de la tabla de un listado queda debajo de la barra pegajosa. Si la tabla cabe a lo ancho, nada la desplaza de costado y la
// cabecera es `sticky` contra la ventana (`true`). Si no cabe, quien la desplaza de costado es un contenedor propio y un `sticky` se pegaría a él:
// la cabecera se corre a mano con el desplazamiento de la página (`--cabecera-corrida`). El servidor supone que no cabe: así nunca se recorta.
export function useCabeceraPegajosa(
  tarjeta: RefObject<HTMLDivElement | null>,
  activa: boolean,
): boolean {
  const [cabe, setCabe] = useState(false)
  useEffect(() => {
    const raiz = tarjeta.current
    const partes = raiz && activa ? partesDe(raiz) : null
    if (!raiz || !partes) {
      return
    }
    const { contenedor, tabla } = partes
    let entra = false
    let cuadro = 0
    const alDesplazar = () => {
      if (!entra) {
        correr(raiz, tabla)
      }
    }
    const medir = () => {
      cuadro = 0
      // Oculta (la pantalla que quedó atrás, la vista de tarjetas), no hay qué medir.
      if (contenedor.clientWidth === 0) {
        return
      }
      entra = tabla.offsetWidth <= contenedor.clientWidth + 1
      setCabe(entra)
      if (entra) {
        raiz.style.removeProperty(VARIABLE_DE_LA_CABECERA)
      } else {
        correr(raiz, tabla)
      }
    }
    const programar = () => {
      if (cuadro === 0) {
        cuadro = requestAnimationFrame(medir)
      }
    }
    medir()
    // La tabla cambia de ancho o de alto; la página, de alto (los chips, un aviso arriba): la línea y la tabla se mueven.
    const observador = new ResizeObserver(programar)
    observador.observe(contenedor)
    observador.observe(tabla)
    observador.observe(document.body)
    window.addEventListener('scroll', alDesplazar, { passive: true })
    window.addEventListener('resize', programar)
    return () => {
      observador.disconnect()
      cancelAnimationFrame(cuadro)
      window.removeEventListener('scroll', alDesplazar)
      window.removeEventListener('resize', programar)
      raiz.style.removeProperty(VARIABLE_DE_LA_CABECERA)
    }
  }, [tarjeta, activa])
  return activa && cabe
}

'use client'

import { useEffect, useState, type RefObject } from 'react'

export const VARIABLE_ALTO_DE_LA_BARRA_DEL_LISTADO = '--alto-de-la-barra-del-listado'

// La barra se pega sólo si no ocupa más de un tercio del alto de la ventana: con el texto al 200 %, una ventana baja o muchos chips, taparía
// la lista que se vino a mirar.
export function seQuedaPegada(altoDeLaBarra: number, altoDeLaVentana: number): boolean {
  return altoDeLaBarra <= altoDeLaVentana / 3
}

// Lo que el navegador deja libre arriba al llevar algo a la vista (el foco que vuelve a una fila, Shift+Tab): la barra superior, el aviso de
// «Ver como», la barra pegajosa y una fila más (la cabecera de la tabla). Así nada enfocado queda tapado.
export function rellenoDeArriba(altoPegado: number): string {
  return `calc(var(--topbar) + var(--alto-del-aviso, 0px) + ${String(altoPegado)}px + var(--fila, 0px))`
}

// Decide si la barra de un listado se pega (`true` hasta medir: el servidor la dibuja pegada) y publica cuánto ocupa pegada en la raíz del
// listado, para lo que se pega debajo (la cabecera de la tabla y el panel de filtros).
export function useBarraPegajosa(
  listado: RefObject<HTMLElement | null>,
  barra: RefObject<HTMLElement | null>,
): boolean {
  const [pegada, setPegada] = useState(true)
  useEffect(() => {
    const contenedor = listado.current
    const elemento = barra.current
    if (!contenedor || !elemento) {
      return
    }
    const pagina = document.documentElement
    const medir = () => {
      const alto = elemento.offsetHeight
      // Oculta (la pantalla que quedó atrás), no hay qué medir.
      if (alto === 0) {
        return
      }
      const cabe = seQuedaPegada(alto, window.innerHeight)
      setPegada(cabe)
      const altoPegado = cabe ? alto : 0
      contenedor.style.setProperty(VARIABLE_ALTO_DE_LA_BARRA_DEL_LISTADO, `${String(altoPegado)}px`)
      pagina.style.scrollPaddingTop = rellenoDeArriba(altoPegado)
    }
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(elemento)
    window.addEventListener('resize', medir)
    return () => {
      observador.disconnect()
      window.removeEventListener('resize', medir)
      contenedor.style.removeProperty(VARIABLE_ALTO_DE_LA_BARRA_DEL_LISTADO)
      pagina.style.scrollPaddingTop = ''
    }
  }, [listado, barra])
  return pegada
}

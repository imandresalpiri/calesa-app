'use client'

import { parseAsString, useQueryState } from 'nuqs'
import { useEffect, useRef, useState } from 'react'
import { esCorto, terminoDelBloque } from '@/shared/lib/filtros/busqueda-en-un-bloque'
import { useTextoDeUrl } from '../filtros/use-texto-de-url'

// Cuánto se espera tras la última tecla para buscar (y escribir la URL).
export const DEMORA_DE_LA_BUSQUEDA_MS = 300

const normalizar = (texto: string) => terminoDelBloque(texto) ?? ''

// La búsqueda en un bloque de una ficha (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): la lupa abierta o cerrada, lo escrito y el término
// que se busca, que vive en la URL con su clave (`?buscar_seguimientos=`): volver lo conserva. La URL se escribe en el navegador (`shallow`,
// `replace`): el servidor no lee el término (lo lee el bloque desde el navegador) y no vuelve a dibujar la ficha por cada tecla. La espera
// la lleva este hook y no `limitUrlUpdates` de nuqs, que demora la URL pero cambia su estado en cada tecla. Con `escribe` falso (el drawer que
// lleva el campo se está cerrando) lo escrito a medias no llega a la URL: no queda un término suelto.
export function useBusquedaDelBloque(clave: string, escribe = true) {
  const [enUrl, setEnUrl] = useQueryState(clave, parseAsString)
  const termino = terminoDelBloque(enUrl)
  const [texto, setTexto] = useTextoDeUrl(termino ?? '', normalizar)
  const [abiertaAqui, setAbiertaAqui] = useState(false)
  const campo = useRef<HTMLInputElement>(null)
  const deseado = terminoDelBloque(texto)

  useEffect(() => {
    if (!escribe || deseado === termino) {
      return
    }
    const espera = setTimeout(() => {
      void setEnUrl(deseado)
    }, DEMORA_DE_LA_BUSQUEDA_MS)
    return () => {
      clearTimeout(espera)
    }
  }, [escribe, deseado, termino, setEnUrl])

  return {
    // Abierta por la persona o porque la URL trae un término (atrás, un enlace).
    abierta: abiertaAqui || termino !== null,
    texto,
    // Lo que se busca, ya esperado: `null` si no hay búsqueda (la lupa cerrada o con menos de 2 caracteres).
    termino,
    // Lo escrito no alcanza: «Escribe 2 o más».
    corto: esCorto(texto),
    // El campo de la lupa: «Limpiar búsqueda» le devuelve el foco.
    campo,
    abrir: () => {
      setAbiertaAqui(true)
    },
    // Escribir la deja abierta aunque se haya abierto por la URL: borrar todo no la cierra bajo el cursor.
    alCambiar: (nuevo: string) => {
      setAbiertaAqui(true)
      setTexto(nuevo)
    },
    // Cierra la lupa y quita el término de la URL en el momento: el bloque vuelve a lo de siempre.
    cerrar: () => {
      setAbiertaAqui(false)
      setTexto('')
      void setEnUrl(null)
    },
    // Quita el término y deja la lupa abierta, con el foco en el campo.
    limpiar: () => {
      setAbiertaAqui(true)
      setTexto('')
      void setEnUrl(null)
      campo.current?.focus()
    },
  }
}

export type BusquedaDelBloque = ReturnType<typeof useBusquedaDelBloque>

'use client'

import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import type { Resultado } from '@/shared/lib/errores'
import { opcionTras } from '@/shared/ui/lista-para-elegir/opcion-tras'
import type { PaginaElegible } from '../../../entities/proyectos/elegibles'

export const ESPERA_AL_ESCRIBIR_MS = 250

type Args<T> = {
  // Estable: cambia sólo cuando cambia dónde se busca, y entonces relee. Nunca lanza.
  leer: (texto: string | null, signal: AbortSignal) => Promise<Resultado<PaginaElegible<T>>>
  // Lo que se busca de lo escrito; nulo = no alcanza y se ofrecen las más recientes.
  interpretar: (texto: string) => string | null
  // La fila que se ve y no se puede elegir.
  deshabilitada?: (fila: T) => boolean
  alElegir: (fila: T) => void
}

type Pedido = { buscado: string | null }
type Respuesta<T> = { pedido: Pedido; resultado: Resultado<PaginaElegible<T>> }

// Pide al abrir y al escribir, de a un pedido: espera, cancela el anterior y descarta su respuesta mirando su `signal`.
function usePagina<T>(buscado: string | null, leer: Args<T>['leer']) {
  const [intento, setIntento] = useState(0)
  // Un pedido por cada cosa que obliga a leer: se compara por identidad para saber si la respuesta es la de ahora.
  const pedido = useMemo<Pedido & { leer: Args<T>['leer']; intento: number }>(
    () => ({ buscado, leer, intento }),
    [buscado, leer, intento],
  )
  const [respuesta, setRespuesta] = useState<Respuesta<T> | null>(null)
  useEffect(() => {
    const control = new AbortController()
    const espera = setTimeout(
      () => {
        void pedido.leer(pedido.buscado, control.signal).then((resultado) => {
          if (!control.signal.aborted) {
            setRespuesta({ pedido, resultado })
          }
        })
      },
      pedido.buscado === null ? 0 : ESPERA_AL_ESCRIBIR_MS,
    )
    return () => {
      clearTimeout(espera)
      control.abort()
    }
  }, [pedido])
  const actual = respuesta?.pedido === pedido
  return {
    // Mientras llega lo nuevo queda a la vista lo anterior.
    pagina: respuesta?.resultado.ok ? respuesta.resultado.data : null,
    // De qué búsqueda es lo que está a la vista.
    deLoBuscado: respuesta?.pedido.buscado ?? null,
    cargando: !actual,
    error: actual && !respuesta.resultado.ok,
    respuesta,
    reintentar: () => {
      setIntento((n) => n + 1)
    },
  }
}

// La opción marcada: la que movió el teclado mientras sea la misma respuesta; si no, la de fábrica. Leyendo, ninguna.
function useMarcada(respuesta: unknown, cargando: boolean, porDefecto: number) {
  const [marcada, setMarcada] = useState<{ de: unknown; indice: number } | null>(null)
  const deAhora = marcada !== null && marcada.de === respuesta ? marcada.indice : porDefecto
  return {
    activa: cargando ? -1 : deAhora,
    marcar: (indice: number) => {
      setMarcada({ de: respuesta, indice })
    },
    olvidar: () => {
      setMarcada(null)
    },
  }
}

// Una lista para elegir con su buscador: lo escrito, la página que lo responde y la opción marcada con el teclado. Sin buscar no hay ninguna marcada; con
// resultados de una búsqueda, la primera que se pueda elegir. Mientras llega la respuesta no se elige nada: Enter no puede elegir una fila de otra búsqueda.
export function useListaParaElegir<T>({
  leer,
  interpretar,
  deshabilitada = () => false,
  alElegir,
}: Args<T>) {
  const [texto, setTexto] = useState('')
  const buscado = interpretar(texto)
  const { pagina, respuesta, ...leida } = usePagina(buscado, leer)
  const filas = leida.error ? [] : (pagina?.filas ?? [])
  const porDefecto =
    leida.deLoBuscado === null ? -1 : filas.findIndex((fila) => !deshabilitada(fila))
  const { activa, marcar, olvidar } = useMarcada(respuesta, leida.cargando, porDefecto)

  function elegir(fila: T) {
    if (!deshabilitada(fila)) {
      alElegir(fila)
    }
  }

  return {
    ...leida,
    texto,
    // Escribir olvida la marca: Enter no elige una fila que lo escrito no filtró.
    escribir: (nuevo: string) => {
      olvidar()
      setTexto(nuevo)
    },
    // Hay algo escrito que todavía no alcanza para buscar.
    faltaTexto: texto.trim() !== '' && buscado === null,
    filas,
    leida: pagina !== null,
    hayMas: !leida.error && (pagina?.hayMas ?? false),
    activa,
    elegir,
    teclear: (evento: KeyboardEvent) => {
      if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
        evento.preventDefault()
        if (!leida.cargando) {
          marcar(opcionTras(evento.key, activa, filas.length))
        }
        return
      }
      if (evento.key === 'Enter') {
        // El buscador nunca envía el formulario.
        evento.preventDefault()
        const fila = filas[activa]
        if (fila !== undefined) {
          elegir(fila)
        }
      }
    },
  }
}

export type ListaParaElegirDe<T> = ReturnType<typeof useListaParaElegir<T>>

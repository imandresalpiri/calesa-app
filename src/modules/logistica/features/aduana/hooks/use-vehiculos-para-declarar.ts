'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cumpleElMinimo } from '@/shared/lib/filtros'
import { enElTope, TOPE_DE_LO_CARGADO } from '@/shared/lib/paginacion'
import {
  leerVehiculosParaDeclarar,
  type PedidoParaElegir,
} from '../../../areas/aduana/composicion.client'
import type { VehiculoParaDeclarar } from '../../../entities/aduana/para-elegir'
import { MINIMO_DE_BUSQUEDA_DE_UNIDADES } from '../../../entities/nucleo/unidad-buscada'

export const ESPERA_AL_BUSCAR_MS = 300

type Args = {
  declaracionId: string
  origenId: string
  // La versión de la declaración que se ve: con una nueva (tras «Recargar»), se vuelve a leer.
  version: string
}

type Consulta = Pick<PedidoParaElegir, 'buscar' | 'soloSinDeclaracion'> & {
  version: string
  intento: number
}

type Leido = {
  consulta: Consulta
  filas: VehiculoParaDeclarar[]
  hayMas: boolean
  error: boolean
}

const SIN_FILAS: VehiculoParaDeclarar[] = []

// La página de «Ver más»: se pide por el cursor de la última fila y se suma a lo que sigue siendo la misma consulta.
function useVerMas(
  pedir: (desde: PedidoParaElegir['desde']) => ReturnType<typeof leerVehiculosParaDeclarar>,
  leido: Leido | null,
  setLeido: (cambio: (antes: Leido | null) => Leido | null) => void,
) {
  const [pedido, setPedido] = useState<{ de: Leido; fallo: boolean } | null>(null)
  const deAhora = pedido !== null && pedido.de === leido ? pedido : null
  return {
    leyendoMas: deAhora !== null && !deAhora.fallo,
    falloAlVerMas: deAhora?.fallo === true,
    verMas: () => {
      const ultima = leido?.filas.at(-1)
      if (!leido || !ultima) {
        return
      }
      setPedido({ de: leido, fallo: false })
      void pedir({ desde: ultima.desde, id: ultima.id }).then((r) => {
        if (!r.ok) {
          setPedido({ de: leido, fallo: true })
          return
        }
        setLeido((antes) =>
          antes === leido
            ? {
                ...antes,
                filas: [...antes.filas, ...r.data.filas].slice(0, TOPE_DE_LO_CARGADO),
                hayMas: r.data.hayMas,
              }
            : antes,
        )
      })
    },
  }
}

// La primera página de una consulta. `pedir` lee otra de la misma, y se cancela con ella.
function usePrimeraPagina(declaracionId: string, origenId: string, consulta: Consulta) {
  const [leido, setLeido] = useState<Leido | null>(null)
  const control = useRef<AbortController | null>(null)
  const pedir = useCallback(
    (desde: PedidoParaElegir['desde']) => {
      control.current ??= new AbortController()
      return leerVehiculosParaDeclarar(
        {
          declaracionId,
          origenId,
          buscar: consulta.buscar,
          soloSinDeclaracion: consulta.soloSinDeclaracion,
          desde,
        },
        control.current.signal,
      )
    },
    [declaracionId, origenId, consulta],
  )

  useEffect(() => {
    const propio = new AbortController()
    control.current = propio
    const espera = setTimeout(
      () => {
        void pedir(null).then((r) => {
          if (!propio.signal.aborted) {
            setLeido({
              consulta,
              filas: r.ok ? r.data.filas : SIN_FILAS,
              hayMas: r.ok && r.data.hayMas,
              error: !r.ok,
            })
          }
        })
      },
      consulta.buscar === null ? 0 : ESPERA_AL_BUSCAR_MS,
    )
    return () => {
      clearTimeout(espera)
      propio.abort()
    }
  }, [consulta, pedir])

  return { leido, setLeido, pedir }
}

// Lo que se dibuja de lo leído. Mientras llega lo nuevo queda a la vista lo anterior.
function loQueSeVe(leido: Leido | null, consulta: Consulta) {
  const alDia = leido?.consulta === consulta
  const error = alDia && leido.error
  const filas = leido === null || error ? SIN_FILAS : leido.filas
  const hayMas = alDia && !error && leido.hayMas
  return {
    // De qué búsqueda es lo que está a la vista.
    buscado: leido?.consulta.buscar ?? null,
    filas,
    esperando: !alDia,
    error,
    hayMas: hayMas && !enElTope(filas),
    enElTope: hayMas && enElTope(filas),
  }
}

// Lo que se busca y la lista que lo responde: sin escribir salen los más recientes; al escribir, tras 300 ms, lo que coincide. Cancela el pedido anterior.
export function useVehiculosParaDeclarar({ declaracionId, origenId, version }: Args) {
  const [texto, setTexto] = useState('')
  const [soloSinDeclaracion, setSoloSinDeclaracion] = useState(true)
  const [intento, setIntento] = useState(0)
  const buscar = cumpleElMinimo(texto, MINIMO_DE_BUSQUEDA_DE_UNIDADES) ? texto.trim() : null
  // Se compara por identidad para saber si lo leído responde a lo de ahora.
  const consulta = useMemo<Consulta>(
    () => ({ buscar, soloSinDeclaracion, version, intento }),
    [buscar, soloSinDeclaracion, version, intento],
  )
  const { leido, setLeido, pedir } = usePrimeraPagina(declaracionId, origenId, consulta)
  const mas = useVerMas(pedir, leido, setLeido)

  return {
    ...mas,
    ...loQueSeVe(leido, consulta),
    texto,
    escribir: setTexto,
    // Hay algo escrito que todavía no alcanza para buscar.
    faltaTexto: texto.trim() !== '' && buscar === null,
    soloSinDeclaracion,
    filtrar: setSoloSinDeclaracion,
    consulta,
    reintentar: () => {
      setIntento((n) => n + 1)
    },
  }
}

export type VehiculosParaDeclarar = ReturnType<typeof useVehiculosParaDeclarar>

'use client'

import type { CampoDeMonto } from '../../../entities/cotizador/destino-de-la-cifra'
import type { LineaEditable } from '../../../entities/cotizador/hoja-editable'
import type { UsoDelPanel } from '../components/ayuda'
import { useAyudaAbierta } from './use-ayuda-abierta'
import { useCeldaElegida } from './use-celda-elegida'
import { useUsarDesdeLaAyuda } from './use-usar-desde-la-ayuda'

type Args = {
  abiertaAlEntrar: boolean
  alRecordar: ((abierta: boolean) => void) | undefined
  lineas: readonly LineaEditable[]
  cajasDelSnapshot: readonly string[]
  moneda: string
  ponerMonto: (id: string, campo: CampoDeMonto, valor: string | null) => void
  // Mientras se guarda, las cifras se apagan con su motivo.
  bloqueada: string | undefined
}

// La ayuda al cotizar de la hoja editable: si está abierta, la celda elegida (`alEnfocar` va en el `onFocus` del `<form>`) y lo que hace tocar una cifra.
export function useAyudaDeLaHoja({ abiertaAlEntrar, alRecordar, bloqueada, ...hoja }: Args) {
  const apertura = useAyudaAbierta(abiertaAlEntrar, alRecordar)
  const { celda, alEnfocar } = useCeldaElegida()
  const { alUsar, celdaEnTexto } = useUsarDesdeLaAyuda({ celda, ...hoja })
  const uso: UsoDelPanel = { alUsar, celdaEnTexto, apagada: bloqueada ?? null }
  return { ...apertura, alEnfocar, uso }
}

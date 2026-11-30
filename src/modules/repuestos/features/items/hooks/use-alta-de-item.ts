'use client'

import { useEffect, useRef, useState } from 'react'
import { useCambiosSinGuardar } from '@/shared/ui/cambios-del-panel'
import {
  ENTRADA_VACIA,
  entradaParaSeguir,
  hayAlgoEscrito,
  type EntradaDelAlta,
} from '../../../entities/items/alta'
import type { ResultadoDelAlta } from './use-altas-y-bajas-de-items'

type Args = {
  // La hoja llegó a su tope: ya no cabe otro ítem.
  llena: boolean
  alAgregar: (id: string, entrada: EntradaDelAlta) => Promise<ResultadoDelAlta>
  alCerrar: () => void
}

export type Rechazo = { campo: keyof EntradaDelAlta | null; motivo: string }

// El foco que se pide tras agregar o rechazar: `n` cambia en cada pedido para que se repita aunque sea el mismo campo.
type PedidoDeFoco = { campo: keyof EntradaDelAlta; n: number }

/** El id de un campo del alta (el de su `<input>` o `<select>`). */
export const ALTA_DE = (campo: keyof EntradaDelAlta) => `alta-${campo}`

// El estado de «Agregar ítem»: lo escrito, el rechazo junto a su campo y el foco. El `id` de cada intento se conserva en los reintentos (la base es idempotente por id: un corte no duplica) y se renueva al agregar.
export function useAltaDeItem({ llena, alAgregar, alCerrar }: Args) {
  const [entrada, setEntrada] = useState<EntradaDelAlta>(ENTRADA_VACIA)
  const [intento, setIntento] = useState(() => crypto.randomUUID())
  const [rechazo, setRechazo] = useState<Rechazo | null>(null)
  const [enCurso, setEnCurso] = useState(false)
  const [foco, setFoco] = useState<PedidoDeFoco>({ campo: 'descripcion', n: 0 })
  const enviando = useRef(false)
  const escrito = hayAlgoEscrito(entrada)
  // Lo escrito se pierde al cerrar: cerrar el panel (Esc, la ✕, el clic afuera) pregunta en su pie.
  useCambiosSinGuardar(
    escrito,
    () => {
      setEntrada(ENTRADA_VACIA)
    },
    { preguntaAlCerrar: true },
  )
  useEffect(() => {
    document.getElementById(ALTA_DE(foco.campo))?.focus()
  }, [foco])
  const pedirFoco = (campo: keyof EntradaDelAlta) => {
    setFoco((previo) => ({ campo, n: previo.n + 1 }))
  }

  const cambiar = (campo: keyof EntradaDelAlta, valor: string) => {
    setEntrada((previa) => ({ ...previa, [campo]: valor }))
    if (rechazo !== null && (rechazo.campo === campo || rechazo.campo === null)) {
      setRechazo(null)
    }
  }

  async function agregar(seguir: boolean) {
    if (enviando.current || llena) {
      return
    }
    enviando.current = true
    setRechazo(null)
    setEnCurso(true)
    const resultado = await alAgregar(intento, entrada)
    enviando.current = false
    setEnCurso(false)
    if (!resultado.ok) {
      setRechazo({ campo: resultado.campo, motivo: resultado.motivo })
      pedirFoco(resultado.campo ?? 'descripcion')
      return
    }
    setIntento(crypto.randomUUID())
    setEntrada(seguir ? entradaParaSeguir(entrada) : ENTRADA_VACIA)
    if (seguir) {
      pedirFoco('descripcion')
    } else {
      alCerrar()
    }
  }

  return {
    entrada,
    cambiar,
    rechazo,
    enCurso,
    escrito,
    vaciar: () => {
      setEntrada(ENTRADA_VACIA)
    },
    agregar,
    errorDe: (campo: keyof EntradaDelAlta) =>
      rechazo?.campo === campo ? rechazo.motivo : undefined,
  }
}

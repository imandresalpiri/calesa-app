'use client'

import { useState } from 'react'
import type { ModoGanada } from './use-modo-ganada'

// Lo que la persona va armando para mover y no debe perderse cuando la lista se relee, la pantalla se repinta o el modal se cierra: la nota que escribió y, si otra persona
// se le adelantó, el aviso de conflicto. Vive en el hueco y no en el modal: tras un conflicto la unidad cambia de fase, los destinos son otros y la nota sigue ahí.
export type ConflictoDeMover = { mensaje: string }

// En el modo «La ganamos» (`ganada`), mover anota además la subasta ganada.
export function useBorradorDeMover(ganada: ModoGanada | null = null) {
  const [nota, setNota] = useState('')
  const [conflicto, setConflicto] = useState<ConflictoDeMover | null>(null)
  return {
    nota,
    conflicto,
    ganada,
    escribir: setNota,
    decirConflicto: (mensaje: string) => {
      setConflicto({ mensaje })
    },
    quitarConflicto: () => {
      setConflicto(null)
    },
    // Se movió: nada de lo armado sirve ya.
    vaciar: () => {
      setNota('')
      setConflicto(null)
    },
  }
}

export type BorradorDeMover = ReturnType<typeof useBorradorDeMover>

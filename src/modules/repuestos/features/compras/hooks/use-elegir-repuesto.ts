'use client'

import { useEffect, useId, useState, type KeyboardEvent } from 'react'
import { opcionTras } from '@/shared/ui/lista-para-elegir/opcion-tras'
import {
  filtrarRepuestos,
  type RepuestoParaElegir,
} from '../../../entities/compras/elegir-repuesto'

// «Sin repuesto» va primero mientras no se busca: es la forma de dejar la compra sin repuesto.
const SIN_REPUESTO: RepuestoParaElegir = { id: '', descripcion: 'Sin repuesto' }

// La opción que recorre el teclado, de una búsqueda: con otro texto se vuelve al principio.
function useActiva(texto: string) {
  const [marca, setMarca] = useState<{ de: string; indice: number } | null>(null)
  return [
    marca !== null && marca.de === texto ? marca.indice : -1,
    (indice: number) => {
      setMarca({ de: texto, indice })
    },
  ] as const
}

type Args = {
  repuestos: readonly RepuestoParaElegir[]
  alElegir: (id: string) => void
  disabled: boolean
}

// El buscador y el teclado de la lista de repuestos de una compra: escribir filtra en el navegador, ↑ ↓ marcan y Enter elige (nunca envía el formulario).
export function useElegirRepuesto({ repuestos, alElegir, disabled }: Args) {
  const id = useId()
  const [texto, setTexto] = useState('')
  const [activa, marcar] = useActiva(texto)
  const filas =
    texto.trim() === '' ? [SIN_REPUESTO, ...repuestos] : filtrarRepuestos(repuestos, texto)
  const idDe = (i: number) => `${id}-${String(i)}`
  const idActiva = activa >= 0 && activa < filas.length ? idDe(activa) : undefined
  useEffect(() => {
    if (idActiva) document.getElementById(idActiva)?.scrollIntoView({ block: 'nearest' })
  }, [idActiva])

  function elegir(indice: number) {
    const fila = filas[indice]
    if (fila) alElegir(fila.id)
  }

  function teclear(evento: KeyboardEvent) {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault()
      marcar(opcionTras(evento.key, activa, filas.length))
    } else if (evento.key === 'Enter') {
      // Dentro del buscador Enter elige; enviar la compra es del botón del pie.
      evento.preventDefault()
      if (!disabled) elegir(activa)
    }
  }

  return { id, idDe, texto, escribir: setTexto, filas, activa, marcar, idActiva, elegir, teclear }
}

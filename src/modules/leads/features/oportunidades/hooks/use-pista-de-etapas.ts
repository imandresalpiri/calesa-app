'use client'

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { EtapaGuardada } from '../../../entities/embudo'
import {
  etapaMasCercana,
  etapaVecinaDeLaPista,
  textoDeCancelada,
  textoDeElegida,
  type PistaDeLaTarjeta,
} from '../../../entities/pista-de-etapas'

type Entrada = {
  pista: PistaDeLaTarjeta
  etapas: readonly EtapaGuardada[]
  // Nulo = se mueve; si no, nada responde (sólo lectura o una movida en curso).
  puedeMover: boolean
  // Soltar o Enter sobre otra etapa: quien la tiene mueve (o pide el motivo, si es perdida).
  alElegir: (etapa: EtapaGuardada) => void
  anunciar: (texto: string) => void
}

type Arrastre = { pointerId: number; desdeX: number; dx: number }

// La manija (el punto actual), con Pointer Events: se corre con `transform` (nada cambia de tamaño) y dice sobre qué punto visible pasa y se
// suelta, por la x del puntero contra los centros de los puntos registrados.
function useManija(
  puedeMover: boolean,
  {
    alPasar,
    alSoltar,
    alCancelar,
  }: Record<'alPasar' | 'alSoltar', (id: string | null) => void> & {
    alCancelar: () => void
  },
) {
  const [arrastre, setArrastre] = useState<Arrastre | null>(null)
  const puntos = useRef(new Map<string, HTMLElement>())

  function bajoElPuntero(x: number): string | null {
    const visibles = [...puntos.current.entries()]
    const centros = visibles.map(([, el]) => {
      const caja = el.getBoundingClientRect()
      return caja.left + caja.width / 2
    })
    return visibles[etapaMasCercana(centros, x)]?.[0] ?? null
  }

  const manija = {
    onPointerDown(evento: PointerEvent<HTMLElement>) {
      if (!puedeMover || evento.button !== 0) {
        return
      }
      evento.preventDefault()
      evento.currentTarget.setPointerCapture(evento.pointerId)
      setArrastre({ pointerId: evento.pointerId, desdeX: evento.clientX, dx: 0 })
    },
    onPointerMove(evento: PointerEvent<HTMLElement>) {
      if (arrastre?.pointerId !== evento.pointerId) {
        return
      }
      setArrastre({ ...arrastre, dx: evento.clientX - arrastre.desdeX })
      alPasar(bajoElPuntero(evento.clientX))
    },
    onPointerUp(evento: PointerEvent<HTMLElement>) {
      if (arrastre?.pointerId !== evento.pointerId) {
        return
      }
      setArrastre(null)
      alSoltar(bajoElPuntero(evento.clientX))
    },
    onPointerCancel() {
      setArrastre(null)
      alCancelar()
    },
    style: arrastre ? { transform: `translateX(${String(arrastre.dx)}px)` } : undefined,
  }

  // Para cada punto visible: guarda su elemento (lo que mide el arrastre).
  const registrar = (etapaId: string) => (el: HTMLElement | null) => {
    if (el) {
      puntos.current.set(etapaId, el)
    } else {
      puntos.current.delete(etapaId)
    }
  }

  return { manija, registrar, arrastrando: arrastre !== null }
}

// Lo que hace la pista de etapas: ←/→ eligen (todas las etapas, también las que no se ven), Enter mueve a la elegida, Esc cancela; arrastrar
// la manija y soltar sobre otro punto visible la mueve. Sin `puedeMover` nada responde.
export function usePistaDeEtapas({ pista, etapas, puedeMover, alElegir, anunciar }: Entrada) {
  const [elegida, setElegida] = useState<string | null>(null)

  function elegir(id: string | null) {
    setElegida(id === pista.etapaId ? null : id)
  }

  function confirmar(id: string | null) {
    const etapa = etapas.find((e) => e.id === id)
    setElegida(null)
    if (etapa && etapa.id !== pista.etapaId) {
      alElegir(etapa)
    }
  }

  const { manija, registrar, arrastrando } = useManija(puedeMover, {
    alPasar: elegir,
    alSoltar: confirmar,
    alCancelar: () => {
      setElegida(null)
    },
  })

  function alTeclado(evento: KeyboardEvent<HTMLElement>) {
    if (!puedeMover) {
      return
    }
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowLeft') {
      evento.preventDefault()
      const paso = evento.key === 'ArrowRight' ? 1 : -1
      const vecina = etapaVecinaDeLaPista(etapas, elegida ?? pista.etapaId, paso)
      if (vecina) {
        elegir(vecina.id)
        anunciar(textoDeElegida(vecina.nombre))
      }
    } else if (evento.key === 'Enter' && elegida !== null) {
      evento.preventDefault()
      confirmar(elegida)
    } else if (evento.key === 'Escape' && elegida !== null) {
      // Esc cancela la elección y nada más (no cierra lo que esté detrás).
      evento.preventDefault()
      evento.stopPropagation()
      setElegida(null)
      anunciar(textoDeCancelada(pista.titulo, pista.etapaNombre))
    }
  }

  return {
    elegida: puedeMover ? elegida : null,
    arrastrando,
    alTeclado,
    // Al salir de la pista, lo elegido con el teclado se olvida sin mover.
    alPerderFoco: () => {
      setElegida(null)
    },
    manija,
    registrar,
  }
}

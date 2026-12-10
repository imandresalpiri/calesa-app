'use client'

import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import {
  llevarAdentro,
  porcentajeDePosicion,
  type Punto,
  type Tamano,
  type VentanaDeCamara,
} from '../../../entities/ventana-de-camara'
import { anuncioDelLugar, arrastrada, empujeDeLaTecla, esArrastre } from '../gesto'

type Entrada = {
  // Dónde está la píldora ahora (px) y cuánto mide.
  posicion: Punto
  medida: Tamano
  navegador: Tamano
  cambiar: (cambios: Partial<VentanaDeCamara>) => void
}

type Inicio = { puntero: Punto; posicion: Punto }

// La píldora (la ventana minimizada) se mueve entera: con el puntero o, enfocada, con las flechas. Es también el botón que la abre: un clic sin arrastre.
// Guarda sólo el lugar (el mismo `x`, `y` de la ventana, que abre donde quedó la píldora); el ancho de la ventana no se toca.
export function useArrastreDeLaPildora({ posicion, medida, navegador, cambiar }: Entrada) {
  const [inicio, setInicio] = useState<Inicio | null>(null)
  const [arrastre, setArrastre] = useState<Punto | null>(null)
  const [anuncio, setAnuncio] = useState('')
  // El clic que el navegador manda al soltar un arrastre no la abre.
  const huboArrastre = useRef(false)

  const guardar = (lugar: Punto) => {
    const porcentaje = porcentajeDePosicion(lugar, medida, navegador)
    cambiar(porcentaje)
    return porcentaje
  }

  const soltar = () => {
    if (arrastre) {
      guardar(arrastre)
    }
    setInicio(null)
    setArrastre(null)
  }

  return {
    lugar: arrastre ?? posicion,
    arrastrando: arrastre !== null,
    anuncio,
    manejadores: {
      onPointerDown: (evento: PointerEvent<HTMLElement>) => {
        if (evento.button !== 0) {
          return
        }
        huboArrastre.current = false
        evento.currentTarget.setPointerCapture(evento.pointerId)
        setInicio({ puntero: { x: evento.clientX, y: evento.clientY }, posicion })
      },
      onPointerMove: (evento: PointerEvent<HTMLElement>) => {
        if (!inicio) {
          return
        }
        const delta = { x: evento.clientX - inicio.puntero.x, y: evento.clientY - inicio.puntero.y }
        if (!huboArrastre.current && !esArrastre(delta)) {
          return
        }
        huboArrastre.current = true
        setArrastre(arrastrada({ posicion: inicio.posicion, medida }, delta, navegador).posicion)
      },
      onPointerUp: soltar,
      onPointerCancel: soltar,
      onKeyDown: (evento: KeyboardEvent<HTMLElement>) => {
        const empuje = empujeDeLaTecla(evento.key, evento.shiftKey)
        if (!empuje) {
          return
        }
        evento.preventDefault()
        const destino = { x: posicion.x + empuje.x, y: posicion.y + empuje.y }
        setAnuncio(anuncioDelLugar(guardar(llevarAdentro(destino, medida, navegador))))
      },
    },
    // Con el teclado (Intro o espacio) el clic llega con `detail` 0 y siempre abre.
    alPulsar: (evento: MouseEvent<HTMLElement>) => {
      if (evento.detail === 0 || !huboArrastre.current) {
        cambiar({ minimizada: false })
      }
    },
  }
}

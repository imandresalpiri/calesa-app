'use client'

import type { Punto, Tamano, VentanaDeCamara } from '../../../entities/ventana-de-camara'
import { useArrastreDeLaPildora } from '../hooks/use-arrastre-de-la-pildora'

type Props = {
  nombre: string
  referencia: (elemento: HTMLButtonElement | null) => void
  // El lugar guardado en px, ya adentro del navegador.
  posicion: Punto
  // Lo que mide la píldora ahora (la medida de lo observado).
  medida: Tamano
  navegador: Tamano
  cambiar: (cambios: Partial<VentanaDeCamara>) => void
}

// La ventana minimizada: «EN VIVO · <nombre>», en el mismo lugar. Se arrastra (o con las flechas, enfocada) y un clic la vuelve a abrir. `w-max`: contra el
// borde derecho no se encoge.
export function PildoraDeLaVentana({ nombre, referencia, ...entrada }: Props) {
  const { lugar, arrastrando, anuncio, manejadores, alPulsar } = useArrastreDeLaPildora(entrada)
  return (
    <>
      <button
        ref={referencia}
        type="button"
        data-ventana-de-camara=""
        data-minimizada=""
        data-arrastrando={arrastrando ? '' : undefined}
        aria-label={`Abrir la ventana de cámara${nombre ? ` de ${nombre}` : ''}`}
        {...manejadores}
        onClick={alPulsar}
        style={{ position: 'fixed', left: lugar.x, top: lugar.y }}
        className="z-40 flex w-max max-w-[calc(100vw-24px)] cursor-grab touch-none items-center gap-2 rounded-(--radius-pill) border border-(--color-line-strong) bg-(--color-surface) px-3 py-1.5 text-(length:--text-xs) font-semibold text-(--color-ink) shadow-(--shadow-md) outline-none select-none focus-visible:ring-2 focus-visible:ring-(--color-primario) data-arrastrando:cursor-grabbing"
      >
        <span className="punto-en-vivo text-(--color-peligro)" aria-hidden />
        <span className="truncate">EN VIVO{nombre ? ` · ${nombre}` : ''}</span>
      </button>
      <span aria-live="polite" className="sr-only" data-anuncio-de-la-pildora="">
        {anuncio}
      </span>
    </>
  )
}

'use client'

import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import { Button } from './button'

// «Atrás» y «Adelante» de la barra superior, como los del navegador: usan su historial (`router.back()` / `router.forward()`). «Atrás» sin página anterior en la
// pestaña queda apagado; «Adelante» queda apagado cuando no hay a dónde ir si el navegador lo deja saber (Navigation API: `canGoBack`/`canGoForward`) y, si no
// se puede saber, encendido y sin efecto.

type NavegacionDelNavegador = EventTarget & { canGoBack: boolean; canGoForward: boolean }

const ATRAS = 1
const ADELANTE = 2
// Lo que dibuja el servidor y la primera pasada del navegador: «Adelante» encendido (no se puede saber), «Atrás» apagado hasta mirar el historial.
const DEL_SERVIDOR = ADELANTE

function laNavegacion(): NavegacionDelNavegador | undefined {
  return (window as unknown as { navigation?: NavegacionDelNavegador }).navigation
}

// Un número de dos bits: así `useSyncExternalStore` compara por valor.
function leer(): number {
  const navegacion = laNavegacion()
  if (navegacion) {
    return (navegacion.canGoBack ? ATRAS : 0) | (navegacion.canGoForward ? ADELANTE : 0)
  }
  return (window.history.length > 1 ? ATRAS : 0) | ADELANTE
}

function suscribir(avisar: () => void): () => void {
  const navegacion = laNavegacion()
  navegacion?.addEventListener('currententrychange', avisar)
  window.addEventListener('popstate', avisar)
  return () => {
    navegacion?.removeEventListener('currententrychange', avisar)
    window.removeEventListener('popstate', avisar)
  }
}

export function useHistorialDelNavegador(): {
  puedeIrAtras: boolean
  puedeIrAdelante: boolean
  atras: () => void
  adelante: () => void
} {
  const router = useRouter()
  const estado = useSyncExternalStore(suscribir, leer, () => DEL_SERVIDOR)
  return {
    puedeIrAtras: (estado & ATRAS) !== 0,
    puedeIrAdelante: (estado & ADELANTE) !== 0,
    atras: () => {
      router.back()
    },
    adelante: () => {
      router.forward()
    },
  }
}

const SIN_ANTERIOR = 'No hay página anterior'
const SIN_SIGUIENTE = 'No hay página siguiente'

// Los dos íconos de la barra. Desde 28 rem de barra (la misma regla de «Recargar la página», que va a su lado) van acá; debajo de eso quedan en el menú
// (`<AtrasYAdelanteEnElMenu>`). La barra es el `@container` (`marco.tsx`). Apagados conservan su `title` (con `disabled` el navegador no lo muestra
// si el botón no recibe el puntero).
export function AtrasYAdelante() {
  const { puedeIrAtras, puedeIrAdelante, atras, adelante } = useHistorialDelNavegador()
  const clases =
    'hidden size-[44px] shrink-0 md:size-9 @min-[28rem]:inline-flex disabled:pointer-events-auto'
  return (
    <>
      <Button
        variant="ghost"
        size="icon-lg"
        className={clases}
        aria-label="Ir atrás"
        title={puedeIrAtras ? 'Ir atrás' : SIN_ANTERIOR}
        disabled={!puedeIrAtras}
        onClick={atras}
      >
        <ArrowLeftIcon aria-hidden />
      </Button>
      <Button
        variant="ghost"
        size="icon-lg"
        className={clases}
        aria-label="Ir adelante"
        title={puedeIrAdelante ? 'Ir adelante' : SIN_SIGUIENTE}
        disabled={!puedeIrAdelante}
        onClick={adelante}
      >
        <ArrowRightIcon aria-hidden />
      </Button>
    </>
  )
}

// Lo mismo, con su nombre a la vista, al pie del menú del celular (donde la barra no tiene lugar).
export function AtrasYAdelanteEnElMenu() {
  const { puedeIrAtras, puedeIrAdelante, atras, adelante } = useHistorialDelNavegador()
  const clases = 'h-[44px] flex-1 justify-start gap-2 px-2 disabled:pointer-events-auto'
  return (
    <div className="mt-4 flex gap-2">
      <Button
        variant="ghost"
        className={clases}
        title={puedeIrAtras ? undefined : SIN_ANTERIOR}
        disabled={!puedeIrAtras}
        onClick={atras}
      >
        <ArrowLeftIcon aria-hidden />
        Ir atrás
      </Button>
      <Button
        variant="ghost"
        className={clases}
        title={puedeIrAdelante ? undefined : SIN_SIGUIENTE}
        disabled={!puedeIrAdelante}
        onClick={adelante}
      >
        <ArrowRightIcon aria-hidden />
        Ir adelante
      </Button>
    </div>
  )
}

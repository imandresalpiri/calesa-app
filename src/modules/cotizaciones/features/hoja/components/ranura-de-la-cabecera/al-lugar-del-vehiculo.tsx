'use client'

import {
  use,
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { ContextoDeLaRanuraDeLaCabecera } from './contexto'

const sinCambios = () => () => undefined

// El contenedor del portal, en la misma celda que la reserva del lugar (`LugarDelVehiculo`), encima de ella. Sólo en el navegador.
function crearElContenedor(): HTMLElement | null {
  if (typeof document === 'undefined') return null
  const div = document.createElement('div')
  div.setAttribute('data-al-lugar', '')
  div.className = 'min-w-0 [grid-area:1/1]'
  return div
}

const aLaVista = (lugar: HTMLElement) => lugar.getClientRects().length > 0

// El lugar al que baja la tarjeta: el registrado que está a la vista; si ninguno lo está (la hoja escondida), donde ya está o el primero.
export function elegirLugarDelVehiculo(
  lugares: ReadonlySet<HTMLElement>,
  actual: Node | null,
): HTMLElement | null {
  const todos = [...lugares]
  return todos.find(aLaVista) ?? todos.find((l) => l === actual) ?? todos[0] ?? null
}

// A quién se le devuelve el foco tras mover el contenedor: a lo de adentro que lo tenía o, si el foco no está en ninguna parte (se fue con el lugar que se desmontó o
// que se escondió), a lo anotado. Nunca se le quita a otra cosa.
function aQuienDevolver(
  activo: Element | null,
  anotado: HTMLElement | null,
  contenedor: HTMLElement,
) {
  if (activo instanceof HTMLElement && contenedor.contains(activo)) return activo
  const sinFoco = activo === null || activo === document.body
  return sinFoco && anotado !== null && contenedor.contains(anotado) ? anotado : null
}

// La tarjeta enfocada cuyo lugar se esconde (al cambiar de vista) pierde el foco antes de que los lugares avisen que cambiaron: se anota para devolvérselo en el nuevo.
function useAnotarElFocoQueSeEsconde(
  contenedor: HTMLElement | null,
  anotar: ((elemento: HTMLElement) => void) | undefined,
) {
  useEffect(() => {
    if (contenedor === null || anotar === undefined) return
    const alSalir = ({ target, relatedTarget }: FocusEvent) => {
      if (relatedTarget === null && target instanceof HTMLElement && !aLaVista(target))
        anotar(target)
    }
    contenedor.addEventListener('focusout', alSalir)
    return () => {
      contenedor.removeEventListener('focusout', alSalir)
    }
  }, [contenedor, anotar])
}

// La tarjeta del vehículo, puesta por `src/app` fuera de la `key` de la hoja, baja por un portal al lugar del vehículo que está a la vista (docs/GLOSARIO.md › «Lugar
// del vehículo»). El contenedor del portal se crea una vez y sólo cambia de lugar: cuando la hoja se vuelve a montar o cambia la vista, React no vuelve a montar la
// tarjeta (Base UI le devuelve el foco al cerrar su panel y el drawer no se corta), y el foco que tenía se le devuelve. En el SSR y al hidratar no se dibuja (la reserva
// del lugar ocupa su sitio). Sin la ranura, la tarjeta va donde está.
export function AlLugarDelVehiculo({ children }: { children: ReactNode }) {
  const ranura = use(ContextoDeLaRanuraDeLaCabecera)
  const hidratada = useSyncExternalStore(
    sinCambios,
    () => true,
    () => false,
  )
  const [contenedor] = useState(crearElContenedor)
  useEffect(
    () => () => {
      contenedor?.remove()
    },
    [contenedor],
  )
  useAnotarElFocoQueSeEsconde(contenedor, ranura?.anotarFocoDelVehiculo)
  const lugares = ranura?.lugaresDelVehiculo
  const tomarFoco = ranura?.tomarFocoDelVehiculo
  useLayoutEffect(() => {
    if (contenedor === null || lugares === undefined || tomarFoco === undefined) return
    const mover = () => {
      const lugar = elegirLugarDelVehiculo(lugares, contenedor.parentNode)
      if (lugar === null || lugar === contenedor.parentNode) return
      const activo = document.activeElement
      const anotado = tomarFoco()
      lugar.appendChild(contenedor)
      aQuienDevolver(activo, anotado, contenedor)?.focus({ preventScroll: true })
    }
    mover()
    const observador = new ResizeObserver(mover)
    for (const lugar of lugares) observador.observe(lugar)
    return () => {
      observador.disconnect()
    }
  }, [contenedor, lugares, tomarFoco])
  if (ranura === null) return children
  return hidratada && contenedor !== null ? createPortal(children, contenedor) : null
}

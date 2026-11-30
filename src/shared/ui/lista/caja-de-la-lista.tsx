'use client'

import { createContext, use, useRef, type ReactNode } from 'react'
import { cn } from 'cn'
import { useDesbordeVertical } from '../use-desborde'
import {
  AREA,
  ATRIBUTO_DEL_AREA,
  CAJA,
  ENVOLTORIO_DEL_AREA,
  HASTA_LA_CAJA,
  PIE,
} from './caja-de-la-lista.estilos'
import { usePosicionDeLaCaja } from './use-posicion-de-la-caja'

// Si lo que se dibuja va dentro de la caja de la lista: la tabla deja su tarjeta y su desplazamiento, y pega su cabecera arriba de la caja.
const EnLaCaja = createContext(false)

export function useEnLaCaja(): boolean {
  return use(EnLaCaja)
}

// Lo de adentro de la tabla (un `<TablaDeLista>` en una celda) ya no está en la caja.
export function FueraDeLaCaja({ children }: { children: ReactNode }) {
  return <EnLaCaja value={false}>{children}</EnLaCaja>
}

type Props = {
  // Arriba de la caja, fuera de ella: dónde está la página, avisos del listado.
  arriba?: ReactNode
  // Al pie, fijo: la paginación, «Seguir buscando», el aviso del tope, la barra de lo elegido.
  pie?: ReactNode
  // Un estado (vacío, vacío por filtro, una página sin filas, error), centrado en la caja sin cambiar su alto.
  centrado?: boolean
  children: ReactNode
}

// La caja de la lista (`docs/GLOSARIO.md`): en un listado con filtros, desde 768 px de ancho, 600 px de alto y 40 rem de listado (variante
// `caja:`, `globals.css`), la lista va en una tarjeta que llena el alto que queda, se desplaza por dentro y deja su pie fijo: la página no se
// desplaza. Por debajo (el celular, el texto al 200 %, una ventana baja), una grilla sin adornos y la página se desplaza como siempre. Va dentro de
// `<FilterShell>`, y cada envoltorio entre el cuerpo del listado y la caja lleva `HASTA_LA_CAJA`.
export function CajaDeLaLista({ arriba, pie, centrado = false, children }: Props) {
  const area = useRef<HTMLDivElement>(null)
  usePosicionDeLaCaja(area)
  const desborde = useDesbordeVertical(area)
  const desplazable = desborde.arriba || desborde.abajo
  return (
    <div className={cn('grid grid-cols-[minmax(0,1fr)] gap-3', HASTA_LA_CAJA)}>
      {arriba}
      <div className={cn('caja:gap-0 grid grid-cols-[minmax(0,1fr)] gap-3', CAJA)}>
        <div className={ENVOLTORIO_DEL_AREA}>
          <div
            ref={area}
            {...{ [ATRIBUTO_DEL_AREA]: '' }}
            {...(desplazable ? { role: 'region', 'aria-label': 'Lista' } : {})}
            className={cn(
              '[container-type:scroll-state] grid grid-cols-[minmax(0,1fr)] gap-3',
              AREA,
              ATRIBUTO_DEL_AREA,
              centrado && 'caja:h-full caja:place-items-center caja:p-6',
            )}
          >
            <EnLaCaja value={true}>{children}</EnLaCaja>
          </div>
        </div>
        {pie ? <div className={PIE}>{pie}</div> : null}
      </div>
    </div>
  )
}

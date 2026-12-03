'use client'

import { createContext, use, type ReactNode } from 'react'

// Si lo que se dibuja es la lista de un listado con filtros: su tabla pega la cabecera debajo de la barra pegajosa.
const EnElListado = createContext(false)

export function useEnElListado(): boolean {
  return use(EnElListado)
}

// Lo de adentro de la tabla (un `<TablaDeLista>` en una celda) ya no es la lista del listado.
export function FueraDelListado({ children }: { children: ReactNode }) {
  return <EnElListado value={false}>{children}</EnElListado>
}

type Props = {
  // Arriba de la lista: dónde está la página, avisos del listado.
  arriba?: ReactNode
  // Al final de la lista: la paginación, «Seguir buscando», el aviso del tope, la barra de lo elegido.
  pie?: ReactNode
  // La lista o el estado que corresponda (vacío, vacío por filtro, una página sin filas, error).
  children: ReactNode
}

// La lista de un listado con filtros (`<FilterShell>`) con lo que va arriba y al final: la página es la que se desplaza.
export function ListaConPie({ arriba, pie, children }: Props) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {arriba}
      <EnElListado value={true}>{children}</EnElListado>
      {pie}
    </div>
  )
}

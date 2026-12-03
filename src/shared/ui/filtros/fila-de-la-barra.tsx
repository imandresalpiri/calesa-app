'use client'

import type { ReactNode } from 'react'
import type { EsquemaDeFiltros } from '@/shared/lib/filtros'
import type { GrupoDeVistaYOpciones } from '../vista-y-opciones/tipos'
import { VistaYOpciones } from '../vista-y-opciones/vista-y-opciones'
import { BotonDeFiltros } from './boton-de-filtros'
import { CampoDeBusqueda } from './controles-de-texto'
import type { useFiltros } from './use-filtros'

type Props = {
  esquema: EsquemaDeFiltros
  filtros: ReturnType<typeof useFiltros>
  // Null: el listado no tiene panel de filtros.
  botonDeFiltros: { abierto: boolean; alPulsar: () => void } | null
  grupos: readonly GrupoDeVistaYOpciones[]
  alCambiarOpciones: (abiertas: boolean) => void
  acciones: ReactNode
}

// Una barra plana: cada pieza envuelve por su cuenta, a la izquierda y en el orden en que se leen (el botón de filtros, el buscador, «Vista
// y opciones», «Nuevo»); el buscador crece y llena el resto de la fila.
export function FilaDeLaBarra(props: Props) {
  const { esquema, filtros, botonDeFiltros, grupos, alCambiarOpciones, acciones } = props
  return (
    <div data-barra-de-filtros className="flex flex-wrap items-center gap-2">
      {botonDeFiltros ? (
        <BotonDeFiltros
          cantidad={Object.keys(filtros.valores.porClave).length}
          abierto={botonDeFiltros.abierto}
          alPulsar={botonDeFiltros.alPulsar}
        />
      ) : null}
      {esquema.busqueda ? (
        <CampoDeBusqueda
          etiqueta={esquema.busqueda.etiqueta}
          marcador={esquema.busqueda.marcador}
          minimo={esquema.busqueda.minimo}
          valor={filtros.valores.busqueda}
          alBuscar={filtros.buscar}
        />
      ) : null}
      <VistaYOpciones grupos={grupos} alCambiarAbierto={alCambiarOpciones} />
      {acciones}
    </div>
  )
}

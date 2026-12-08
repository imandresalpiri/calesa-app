'use client'

import { arrayMove } from '@dnd-kit/sortable'
import { useState } from 'react'
import {
  useFocoTrasMover,
  type Movimiento,
} from '@/shared/ui/lista-de-catalogo/use-foco-tras-mover'
import { cambiarBloque, type BloqueElegido } from '../../../entities/disposicion-de-inicio'
import { moverFila } from '../../../entities/personalizar'
import { FilaDeBloque } from './fila-de-bloque'
import { OrdenArrastrable } from './orden-arrastrable'

type Props = {
  filas: readonly BloqueElegido[]
  tituloDe: (clave: string) => string
  // `dicho` es lo que se anuncia al quedar guardado.
  alElegir: (filas: readonly BloqueElegido[], dicho?: string) => void
}

const PREFIJO = 'inicio-bloque'

// Las filas de «Personalizar» de Inicio: se ordenan arrastrando o con «Subir» y «Bajar», que dicen el lugar nuevo y conservan el foco.
export function ListaDeBloques({ filas, tituloDe, alElegir }: Props) {
  const [movimiento, fijarMovimiento] = useState<Movimiento | null>(null)
  useFocoTrasMover(PREFIJO, movimiento)

  const elegirOrden = (nuevas: readonly BloqueElegido[], clave: string) => {
    const lugar = nuevas.findIndex((fila) => fila.clave === clave) + 1
    alElegir(
      nuevas,
      `${tituloDe(clave)}: lugar ${String(lugar)} de ${String(nuevas.length)}. Guardado`,
    )
  }

  return (
    <OrdenArrastrable
      claves={filas.map((fila) => fila.clave)}
      tituloDe={tituloDe}
      alSoltar={(clave, sobre) => {
        const de = filas.findIndex((fila) => fila.clave === clave)
        const a = filas.findIndex((fila) => fila.clave === sobre)
        elegirOrden(arrayMove([...filas], de, a), clave)
      }}
    >
      {filas.map((fila, indice) => (
        <FilaDeBloque
          key={fila.clave}
          prefijo={PREFIJO}
          fila={fila}
          titulo={tituloDe(fila.clave)}
          primera={indice === 0}
          ultima={indice === filas.length - 1}
          alCambiar={(cambio) => {
            alElegir(cambiarBloque(filas, fila.clave, cambio))
          }}
          alMover={(direccion) => {
            elegirOrden(moverFila(filas, fila.clave, direccion), fila.clave)
            fijarMovimiento((anterior) => ({
              id: fila.clave,
              direccion,
              veces: (anterior?.veces ?? 0) + 1,
            }))
          }}
        />
      ))}
    </OrdenArrastrable>
  )
}

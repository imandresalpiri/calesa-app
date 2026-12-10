'use client'

import type { Categoria, OrigenResumen } from '@/modules/origenes/client'
import { Modal } from '@/shared/ui/modal'
import type { Vehiculo } from '../../../../entities/vehiculo'
import { CuerpoDeLaFichaCompleta } from './cuerpo-de-la-ficha-completa'
import { PieDeLaFichaCompleta } from './pie-de-la-ficha-completa'

export type PropsDeLaFichaCompleta = {
  vehiculo: Vehiculo
  origen: OrigenResumen
  categorias: readonly Categoria[]
  // La fase actual, entre las del flujo del origen; null = sin fase.
  fase: { nombre: string; color: string } | null
  // El pie ofrece «Abrir en Vehículos»: sí desde la lista y la unidad de logística; no en la ficha del vehículo.
  abrirEnVehiculos: boolean
}

type Props = PropsDeLaFichaCompleta & {
  abierto: boolean
  alCerrar: () => void
}

// La ficha completa del vehículo (docs/GLOSARIO.md › «Ficha completa (del vehículo)»; docs/UX.md › «Vehículo»): un modal grande, entero en el celular,
// que mide siempre lo mismo. El título y el pie quedan quietos y el cuerpo se desplaza. Sólo lectura: ningún control de administración. Vive en
// `?ver=ficha`: «atrás» y Esc la cierran y el foco vuelve a quien la abrió.
export function ModalDeFichaCompleta({ abierto, alCerrar, abrirEnVehiculos, ...cuerpo }: Props) {
  const { vehiculo } = cuerpo
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={vehiculo.titulo}
      ancho="grande"
      completoEnCelular
      altoFijo
      pie={abrirEnVehiculos ? <PieDeLaFichaCompleta vehiculoId={vehiculo.id} /> : undefined}
    >
      <CuerpoDeLaFichaCompleta {...cuerpo} />
    </Modal>
  )
}

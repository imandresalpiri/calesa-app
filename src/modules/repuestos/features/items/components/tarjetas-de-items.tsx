'use client'

import { XCELL_COMPACTA } from '@/shared/ui/xcell'
import type { FilaDeLaHoja } from '../../../entities/items/hoja'
import type { ApoyoDeLaLista } from './apoyo-de-la-tabla'
import { TarjetaDeItem } from './tarjeta-de-item'

// Los repuestos del proyecto en tarjetas (el celular, o escritorio si así se eligió): todas del mismo alto, en una, dos o tres columnas según el ancho. `minmax(0, 1fr)`: con el texto al 200 %
// ninguna ensancha la página.
export function TarjetasDeItems({
  filas,
  apoyo,
}: {
  filas: readonly FilaDeLaHoja[]
  apoyo: ApoyoDeLaLista
}) {
  return (
    <ul
      aria-label="Repuestos del proyecto"
      className={`grid auto-rows-fr grid-cols-[minmax(0,1fr)] gap-2 md:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(3,minmax(0,1fr))] ${XCELL_COMPACTA}`}
    >
      {filas.map((fila) => (
        <TarjetaDeItem key={fila.id} fila={fila} apoyo={apoyo} />
      ))}
    </ul>
  )
}

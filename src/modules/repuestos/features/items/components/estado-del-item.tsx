import type { ReactNode } from 'react'
import { TarjetaDeAjustes } from '@/shared/ui/tarjetas-de-ajustes'
import type { FaseDelItem } from '../../../entities/nucleo/item'
import { FaseDelItemInsignia } from './fase-del-item'

type Props = {
  fase: Pick<FaseDelItem, 'nombre' | 'color'> | null
  // Lo que sigue (de `logistica`) y la cotización al cliente (del área `cotizador`): cada uno con su única acción.
  queFalta: ReactNode
  cotizacion: ReactNode
}

// Un renglón con su rótulo a la izquierda y de alto fijo (más alto apilado, en un panel angosto): leer y releer no mueven lo de abajo.
function Renglon({
  rotulo,
  alto,
  children,
}: {
  rotulo: string
  alto: string
  children: ReactNode
}) {
  return (
    <div
      className={`grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-2 py-1 first:pt-0 last:pb-0 ${alto}`}
      data-renglon-del-estado={rotulo}
    >
      <dt className="text-(length:--text-sm) leading-5 text-(--color-ink-soft)">{rotulo}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  )
}

// El «Estado» del ítem (`docs/GLOSARIO.md` › «Estado del ítem»): las dos cosas que se confunden, cada una con su nombre: en qué paso del flujo va y cómo va su cotización al cliente.
export function EstadoDelItem({ fase, queFalta, cotizacion }: Props) {
  return (
    <TarjetaDeAjustes titulo="Estado" densidad="compacta">
      {/* El único `@container`: los altos y lo de adentro (también lo de `logistica`) se apilan en el mismo ancho. */}
      <dl className="@container divide-y divide-(--color-line)">
        <Renglon rotulo="Paso" alto="h-34 @xl:h-18">
          <div className="grid min-w-0 gap-1 @xl:grid-cols-[minmax(0,auto)_minmax(0,1fr)] @xl:items-center @xl:gap-3">
            <div className="min-w-0">
              <FaseDelItemInsignia fase={fase} />
            </div>
            <div className="min-w-0">{queFalta}</div>
          </div>
        </Renglon>
        <Renglon rotulo="Cotización al cliente" alto="h-26 @xl:h-18">
          {cotizacion}
        </Renglon>
      </dl>
    </TarjetaDeAjustes>
  )
}

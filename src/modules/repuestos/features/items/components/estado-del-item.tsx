import type { ReactNode } from 'react'
import { TarjetaDeAjustes } from '@/shared/ui/tarjetas-de-ajustes'
import { haceCuantoEnElEstado } from '../../../entities/items/dias'
import type { FaseDelItem } from '../../../entities/nucleo/item'
import { FaseDelItemInsignia } from './fase-del-item'

type Props = {
  fase: Pick<FaseDelItem, 'nombre' | 'color'> | null
  // Desde cuándo está en esa fase (ISO) y la lectura contra la que se cuenta («hace N días» cuenta con el reloj del servidor); sin ellos, sólo la fase.
  faseDesde: string | null
  ahora: string | null
  zona: string | null
  // Lo que sigue (de `logistica`) y la cotización al cliente (del área `cotizador`): cada uno con su única acción.
  queFalta: ReactNode
  cotizacion: ReactNode
  // La línea de tiempo corta de los últimos cambios de fase (de `logistica`); nulo si quien mira no ve el historial.
  historial: ReactNode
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

// «Estado y seguimiento» (`docs/GLOSARIO.md` › «Estado del ítem»): lo primero que se lee del ítem. Las dos cosas que se confunden, cada una con su nombre (en qué paso del flujo va, con su color y desde
// cuándo, y cómo va su cotización al cliente) y, debajo, sus últimos cambios de fase.
export function EstadoDelItem({
  fase,
  faseDesde,
  ahora,
  zona,
  queFalta,
  cotizacion,
  historial,
}: Props) {
  const desde =
    fase !== null && faseDesde !== null && ahora !== null && zona !== null
      ? haceCuantoEnElEstado(faseDesde, ahora, zona)
      : null
  return (
    <TarjetaDeAjustes titulo="Estado y seguimiento" densidad="compacta">
      {/* El único `@container`: los altos y lo de adentro (también lo de `logistica`) se apilan en el mismo ancho. */}
      <dl className="@container divide-y divide-(--color-line)">
        <Renglon rotulo="Paso" alto="h-40 @xl:h-18">
          <div className="grid min-w-0 gap-1 @xl:grid-cols-[minmax(0,auto)_minmax(0,1fr)] @xl:items-center @xl:gap-3">
            <div className="grid min-w-0 justify-items-start gap-0.5">
              <FaseDelItemInsignia fase={fase} />
              {desde === null ? null : (
                <span className="text-(length:--text-xs) text-(--color-ink-soft)" data-desde-hace>
                  {desde}
                </span>
              )}
            </div>
            <div className="min-w-0">{queFalta}</div>
          </div>
        </Renglon>
        <Renglon rotulo="Cotización al cliente" alto="h-26 @xl:h-18">
          {cotizacion}
        </Renglon>
      </dl>
      {historial}
    </TarjetaDeAjustes>
  )
}

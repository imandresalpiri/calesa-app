'use client'

import type { ComponentProps } from 'react'
import { useALaVista } from '@/shared/ui/use-a-la-vista'
import type { RanuraReservada } from '../../../../entities/tarjetas-de-la-ficha'
import {
  EsqueletoDeLasTarjetas,
  RanuraPorLlegar,
} from '../../../fichas/components/esqueleto-de-las-tarjetas'
import { TarjetasDelLeadDiferido } from './diferidos'

// Las tarjetas del lead bajo el título que dibuja el servidor: un nodo que se observa y, la primera vez que está a 200 px de la vista, el código y la lectura. Hasta entonces, el
// esqueleto. Con un término de la lupa en la URL (atrás, un enlace) se montan enseguida: la búsqueda no espera a que se acerque. Quien las monta pone `key` con el id (pasar de
// una ficha a otra empieza de cero). `ranura` (lo leyó el servidor): el esqueleto reserva la ranura fija; con un término no hay ranura.
export function TarjetasDelLeadAlAcercarse({
  ranura = 'ninguna',
  ...props
}: ComponentProps<typeof TarjetasDelLeadDiferido> & { ranura?: RanuraReservada }) {
  const [observar, visto] = useALaVista<HTMLDivElement>()
  const buscando = (props.busqueda?.termino ?? null) !== null
  return (
    <div ref={observar} className="min-w-0">
      <RanuraPorLlegar value={buscando ? 'ninguna' : ranura}>
        {visto || buscando ? (
          <TarjetasDelLeadDiferido {...props} />
        ) : (
          <EsqueletoDeLasTarjetas sinPie />
        )}
      </RanuraPorLlegar>
    </div>
  )
}

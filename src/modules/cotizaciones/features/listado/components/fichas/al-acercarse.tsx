'use client'

import type { ComponentProps } from 'react'
import { useALaVista } from '@/shared/ui/use-a-la-vista'
import { EsqueletoDeLasTarjetas } from '../../../fichas/components/esqueleto-de-las-tarjetas'
import { TarjetasDelLeadDiferido } from './diferidos'

// Las tarjetas del lead bajo el título que dibuja el servidor: un nodo que se observa y, la primera vez que está a 200 px de la vista, el código y la lectura. Hasta entonces, el
// esqueleto. Con un término de la lupa en la URL (atrás, un enlace) se montan enseguida: la búsqueda no espera a que se acerque. Quien las monta pone `key` con el id (pasar de
// una ficha a otra empieza de cero).
export function TarjetasDelLeadAlAcercarse(props: ComponentProps<typeof TarjetasDelLeadDiferido>) {
  const [observar, visto] = useALaVista<HTMLDivElement>()
  const buscando = (props.busqueda?.termino ?? null) !== null
  return (
    <div ref={observar} className="min-w-0">
      {visto || buscando ? (
        <TarjetasDelLeadDiferido {...props} />
      ) : (
        <EsqueletoDeLasTarjetas sinPie />
      )}
    </div>
  )
}

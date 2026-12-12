import type { HuecoDeLaUnidad } from '../../../entities/nucleo/hueco'
import type { UnidadAbierta } from '../../../entities/nucleo/unidad'
import { ContenidoDeLaTarjeta } from '../../nucleo/components/tarjeta-de-la-unidad'
import { HistorialCortoDelItem } from './historial-corto-del-item'

type Props = {
  unidad: UnidadAbierta
  // Los huecos visibles (`huecosVisibles`): sin el de «Historial», nada.
  huecos: readonly HuecoDeLaUnidad[]
}

// El historial de un ítem para su panel: la línea de tiempo corta y, tras «Ver todo», el hueco entero. Compatible con servidor (el hueco llega ya armado); nulo si la persona no lo ve.
export function HistorialDelItem({ unidad, huecos }: Props) {
  const hueco = huecos.find((h) => h.clave === 'historial')
  if (hueco?.repuesto?.componente === undefined) return null
  return (
    <HistorialCortoDelItem
      unidad={unidad}
      completo={<ContenidoDeLaTarjeta clave="historial" unidad={unidad} huecos={[hueco]} />}
    />
  )
}

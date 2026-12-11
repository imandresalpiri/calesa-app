import { Badge } from '@/shared/ui/badge'
import type { FilaDeStock } from '../../../entities/stock/listado'
import { SIN_FASE_EN_EL_STOCK } from '../../../entities/stock/vista'

// «Dónde está» un repuesto en stock: la fase de su ítem, con su punto de color (el de la fase en la base: ningún color fijo). El texto lleva el significado, nunca sólo el color.
export function DondeEstaElStock({
  fila,
}: {
  fila: Pick<FilaDeStock, 'faseNombre' | 'faseColor'>
}) {
  if (fila.faseNombre === null) {
    return <Badge variant="outline">{SIN_FASE_EN_EL_STOCK}</Badge>
  }
  return (
    <Badge variant="outline">
      <span
        aria-hidden
        className="size-2 rounded-full"
        style={fila.faseColor ? { backgroundColor: fila.faseColor } : undefined}
      />
      {fila.faseNombre}
    </Badge>
  )
}

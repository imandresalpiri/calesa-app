'use client'

import { Badge } from '@/shared/ui/badge'
import { useRegional } from '@/shared/ui/regional'
import { textoDelSello, type Pago } from '../../../entities/dinero/pago'

// El estado de un pago como insignia con texto: «Sin confirmar» o «Confirmado» (quién y cuándo, en su `title`). Un pago anulado deja la lista: la base lo guarda con su motivo en la
// actividad.
export function InsigniaDelPago({ pago }: { pago: Pago }) {
  const { zonaHoraria } = useRegional()
  return (
    <Badge
      variant={pago.confirmado ? 'secondary' : 'outline'}
      title={textoDelSello(pago, zonaHoraria) ?? undefined}
      data-sello={pago.confirmado ? 'confirmado' : 'sin-confirmar'}
    >
      {pago.confirmado ? 'Confirmado' : 'Sin confirmar'}
    </Badge>
  )
}

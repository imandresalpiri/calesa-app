'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useNoGanada } from '@/modules/vehiculos/client'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import type { AccionDeLaFila } from '../accion-de-la-fila'
import type { DetalleDeLaFila } from '../../../entities/alertas/fila'
import type { FilaDeLaBandeja } from '../../../entities/alertas/grupo-leido'
import { clasesDelBotonDeFila, SIN_CONEXION_EN_LA_BANDEJA } from './boton-de-la-fila'
import { RenglonDeLaBandeja } from './renglon-de-la-bandeja'

type Props = {
  fila: FilaDeLaBandeja
  detalle: DetalleDeLaFila
  accion: Extract<AccionDeLaFila, { tipo: 'resolver' }>
}

const RENGLON = 'min-h-11 md:min-h-8'

// Una subasta sin resolver: «Resolver» ofrece «La ganamos» (a la página del vehículo en su modo `?ganada=si`: ahí se elige a dónde pasa) y «No la ganamos», que se hace aquí con su
// «Deshacer» de 10 s. Al lograrlo la lista se vuelve a leer. Un conflicto (otra persona la resolvió) o un error se dicen en la fila.
export function FilaSinResolver({ fila, detalle, accion }: Props) {
  const router = useRouter()
  const enLinea = useEnLinea()
  const { marcar, enviando, conflicto, error } = useNoGanada({
    vehiculoId: accion.vehiculoId,
    origenId: accion.origenId,
    alLograrlo: () => {
      router.refresh()
    },
  })
  return (
    <RenglonDeLaBandeja
      fila={fila}
      detalle={detalle}
      problema={conflicto ?? error}
      accion={
        <span title={enLinea ? undefined : SIN_CONEXION_EN_LA_BANDEJA}>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="outline" size="sm" className={clasesDelBotonDeFila(false)} />
              }
              disabled={enviando || !enLinea}
              aria-label={`Resolver: ${fila.nombre}`}
            >
              Resolver
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLinkItem
                className={RENGLON}
                closeOnClick
                aria-label={`La ganamos: ${fila.nombre}`}
                render={<Link href={accion.hrefDeLaGanamos as Route} prefetch={false} />}
              >
                La ganamos
              </DropdownMenuLinkItem>
              <DropdownMenuItem
                className={RENGLON}
                aria-label={`No la ganamos: ${fila.nombre}`}
                onClick={() => {
                  void marcar(true)
                }}
              >
                No la ganamos
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </span>
      }
    />
  )
}

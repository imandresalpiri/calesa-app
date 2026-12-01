'use client'

import type { ComponentProps } from 'react'
import { Button } from '@/shared/ui/button'
import { TAMANO_DEL_ICONO } from './estilos'

type Props = Omit<ComponentProps<typeof Button>, 'children'> & {
  nombre: string
  total: number
}

// «+N»: abre todos los teléfonos del cliente. El mismo botón en frío (antes de que llegue el popover) y como disparador del popover.
export function BotonDeTodosLosTelefonos({ nombre, total, className, ...props }: Props) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={`Ver los ${String(total)} teléfonos de ${nombre}`}
      title={`Ver los ${String(total)} teléfonos de ${nombre}`}
      className={`${TAMANO_DEL_ICONO} tabular-nums ${className ?? ''}`}
      {...props}
    >
      +{total - 1}
    </Button>
  )
}

'use client'

import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/shared/ui/popover'
import { AccionesDelTelefono } from './acciones-del-telefono'
import { BotonDeTodosLosTelefonos } from './boton-de-todos-los-telefonos'
import type { TelefonoParaMostrar } from './tipos'

type Props = {
  abierto: boolean
  alCambiar: (abierto: boolean) => void
  nombre: string
  telefonos: TelefonoParaMostrar[]
}

const rotulo = (telefono: TelefonoParaMostrar) =>
  telefono.principal ? 'Principal' : (telefono.etiqueta ?? 'Extra')

// Todos los teléfonos del cliente (el principal y los extras, como mucho 21), cada uno con sus tres acciones. Se desplaza por dentro si no
// cabe. Llega diferido: la página no paga su código en frío.
export function PopoverDeTelefonos({ abierto, alCambiar, nombre, telefonos }: Props) {
  return (
    <Popover open={abierto} onOpenChange={alCambiar}>
      <PopoverTrigger
        render={<BotonDeTodosLosTelefonos nombre={nombre} total={telefonos.length} />}
      />
      <PopoverContent
        align="end"
        className="max-h-[min(28rem,var(--available-height))] w-80 max-w-(--available-width) overflow-y-auto"
      >
        <PopoverTitle className="truncate text-(length:--text-sm) text-(--color-ink)">
          Teléfonos de {nombre}
        </PopoverTitle>
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
          {telefonos.map((telefono) => (
            <li key={telefono.numero} className="flex min-w-0 items-center gap-2">
              <div className="grid min-w-0 flex-1">
                <span className="truncate text-(length:--text-xs) text-(--color-ink-soft)">
                  {rotulo(telefono)}
                </span>
                <span className="truncate text-(length:--text-sm) text-(--color-ink) tabular-nums">
                  {telefono.mostrado}
                </span>
              </div>
              <AccionesDelTelefono telefono={telefono} />
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

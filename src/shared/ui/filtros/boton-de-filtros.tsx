'use client'

import { FunnelIcon } from 'lucide-react'
import { Button } from '../button'

// El nombre del botón para el lector: «Filtros» y, con filtros puestos, cuántos («Filtros, 2 activos»).
export function nombreDelBotonDeFiltros(cantidad: number): string {
  if (cantidad === 0) {
    return 'Filtros'
  }
  return cantidad === 1 ? 'Filtros, 1 activo' : `Filtros, ${cantidad} activos`
}

// El botón de filtros (`docs/GLOSARIO.md`), a la izquierda del buscador: abre el panel (o lo pliega, en escritorio). Sólo el ícono; con filtros puestos, cuántos en una
// insignia (que el lector no lee: lo dice el nombre). `title` lo nombra al pasar el puntero.
export function BotonDeFiltros(props: {
  cantidad: number
  abierto: boolean
  alPulsar: () => void
}) {
  const nombre = nombreDelBotonDeFiltros(props.cantidad)
  return (
    <Button
      variant="outline"
      size="icon-lg"
      className="relative size-[44px] shrink-0 md:size-9"
      aria-label={nombre}
      title={nombre}
      aria-expanded={props.abierto}
      onClick={props.alPulsar}
    >
      <FunnelIcon aria-hidden />
      {props.cantidad > 0 ? (
        <span
          aria-hidden
          className="absolute -top-1 -right-1 min-w-4 rounded-full bg-(--color-primario) px-1 text-center text-(length:--text-xs) leading-4 text-(--color-sobre-primario) tabular-nums"
        >
          {props.cantidad}
        </span>
      ) : null}
    </Button>
  )
}

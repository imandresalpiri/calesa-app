import type { ReactNode } from 'react'

// La tarjeta de un paso de arriba de la hoja de cotizar («Hoja · Preventa», «Cliente», «Vista previa», «Privada»): todas iguales, de relleno mediano, de un mismo alto
// mínimo (48 px: alcanza para un dedo) y de un ancho que pone la grilla de la fila, no su contenido: lo que cambia dentro (un nombre, un interruptor) no mueve nada.
export const CLASE_DE_LA_TARJETA_DE_PASO =
  'flex min-h-12 w-full min-w-0 items-center gap-2.5 rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) px-2.5 text-left text-(length:--text-sm) font-medium text-(--color-ink)'

// El punto de estado de la izquierda: de acento = hecho o activo; gris = falta. Decorativo: el estado lo dice el texto de la tarjeta.
export function PuntoDeEstado({ hecho }: { hecho: boolean }) {
  return (
    <span
      aria-hidden
      data-hecho={hecho ? '' : undefined}
      className={`size-2.5 shrink-0 rounded-full ${hecho ? 'bg-(--color-primario)' : 'bg-(--color-line-strong)'}`}
    />
  )
}

// Lo de adentro de una tarjeta de paso: el punto, el ícono (ya dibujado, decorativo) y lo que dice, que se corta con «…» en vez de crecer.
export function ContenidoDeLaTarjetaDeUnPaso({
  hecho,
  icono,
  children,
}: {
  hecho: boolean
  icono: ReactNode
  children: ReactNode
}) {
  return (
    <>
      <PuntoDeEstado hecho={hecho} />
      <span aria-hidden className="shrink-0 text-(--color-ink-soft)">
        {icono}
      </span>
      {children}
    </>
  )
}

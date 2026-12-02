import type { Route } from 'next'
import Link from 'next/link'
import { cn } from 'cn'
import { Badge } from './badge'

export type EnlaceDeOrigen = {
  clave: string
  nombre: string
  // Sin color (la pestaña «Todos») no lleva punto.
  color?: string | null
  activo?: boolean
  href: string
}

type Props = {
  enlaces: readonly EnlaceDeOrigen[]
  actual: string
}

// La barra de pestañas de origen de `/vehiculos` y `/cotizaciones`: una pestaña por origen, como enlaces limpios (`?origen=`). El nombre y el color vienen de
// la fila. Con muchos, la barra se desplaza dentro de su ancho.
export function EnlacesDeOrigen({ enlaces, actual }: Props) {
  return (
    <nav aria-label="Orígenes" className="-mx-1 overflow-x-auto border-b border-(--color-line)">
      <ul className="flex min-w-max gap-1 px-1">
        {enlaces.map((enlace) => (
          <li key={enlace.clave}>
            <Link
              href={enlace.href as Route}
              aria-current={enlace.clave === actual ? 'page' : undefined}
              className={cn(
                '-mb-px flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 text-(length:--text-sm) text-(--color-ink-soft) outline-none hover:text-(--color-ink) focus-visible:shadow-(--shadow-focus) md:min-h-9',
                'aria-[current=page]:border-(--color-primario) aria-[current=page]:font-medium aria-[current=page]:text-(--color-ink)',
              )}
            >
              {enlace.color ? (
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: enlace.color }}
                />
              ) : null}
              {enlace.nombre}
              {enlace.activo === false ? <Badge variant="outline">Inactivo</Badge> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

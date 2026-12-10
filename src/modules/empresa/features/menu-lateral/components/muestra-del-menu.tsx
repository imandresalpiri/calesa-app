'use client'

import { cn } from 'cn'
import type { ReactNode } from 'react'
import { urlPublicaONull } from '@/shared/lib/almacen'
import type { MostrarEnElMenu } from '@/shared/lib/marca-del-menu'
import { MarcaDelMenu } from '@/shared/ui/marca-del-menu'
import type { LogoDelMenu } from '../../../entities/menu-lateral'

type Props = {
  nombre: string
  mostrar: MostrarEnElMenu
  // Lo que dibujaría el menú (`logoDelMenuDeLaLista()`); nulo, ningún logo.
  logo: LogoDelMenu | null
}

// Cómo queda arriba del menú lateral, en el tema claro y en el oscuro lado a lado: una variante elegida va en los dos, y así se ve si en uno no se lee.
// Cada caja tiene el ancho y el alto del encabezado del menú: cambiar de opción no mueve nada.
export function MuestraDelMenu({ nombre, mostrar, logo }: Props) {
  const claro = urlPublicaONull('marca', logo?.ruta)
  const oscuro = urlPublicaONull('marca', logo?.rutaOscura ?? logo?.ruta)
  return (
    <div className="flex flex-wrap gap-3">
      <Caja titulo="Claro">
        <MarcaDelMenu
          nombre={nombre}
          mostrar={mostrar}
          logoUrl={claro}
          logoOscuroUrl={null}
          muestra
        />
      </Caja>
      <Caja titulo="Oscuro" oscuro>
        <MarcaDelMenu
          nombre={nombre}
          mostrar={mostrar}
          logoUrl={oscuro}
          logoOscuroUrl={null}
          muestra
        />
      </Caja>
    </div>
  )
}

// La caja con la piel del encabezado del menú. `oscuro`: la clase `dark` en un envoltorio (la variante `dark` mira a los descendientes).
function Caja({
  titulo,
  oscuro,
  children,
}: {
  titulo: string
  oscuro?: boolean
  children: ReactNode
}) {
  return (
    <figure className="grid gap-1">
      <figcaption className="text-(length:--text-xs) text-(--color-ink-faint)">{titulo}</figcaption>
      <div className={cn(oscuro && 'dark')}>
        <div className="flex h-(--topbar) w-(--sidebar) max-w-full items-center rounded-(--radius-md) border border-(--color-line) bg-(--color-surface) px-4">
          {children}
        </div>
      </div>
    </figure>
  )
}

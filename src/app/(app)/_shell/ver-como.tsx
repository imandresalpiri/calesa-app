'use client'

import { EyeIcon } from 'lucide-react'
import { usePerspectiva } from '@/modules/equipo/shell.client'
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/shared/ui/dropdown-menu'

// Alto de un renglón del menú: cómodo para el dedo en móvil, compacto con mouse.
const RENGLON = 'min-h-11 md:min-h-8'
// El valor del renglón «sin perspectiva» (los demás llevan el id de su rol).
const SIN_PERSPECTIVA = 'yo'

// «Ver como» en el menú del usuario: un acceso de la rejilla (`acceso`: sus clases) que abre la lista de roles para mirar la app con sus permisos. Sólo lo
// ve quien puede usarla (quien gestiona roles); para el resto no ocupa lugar. La flecha del submenú no se dibuja: el acceso es una baldosa como las demás.
export function VerComo({ acceso }: { acceso: string }) {
  const { disponible, rol, roles, verComo, salir, enCurso } = usePerspectiva()
  if (!disponible) {
    return null
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className={`${acceso} [&>svg:last-child]:hidden`}>
        <EyeIcon aria-hidden />
        <span>Ver como</span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent side="left" className="max-w-(--available-width) min-w-48">
        <DropdownMenuRadioGroup
          value={rol?.id ?? SIN_PERSPECTIVA}
          onValueChange={(valor: string) => {
            void (valor === SIN_PERSPECTIVA ? salir() : verComo(valor))
          }}
        >
          <DropdownMenuRadioItem value={SIN_PERSPECTIVA} className={RENGLON} disabled={enCurso}>
            Yo, con mis permisos
          </DropdownMenuRadioItem>
          {roles.map((opcion) => (
            <DropdownMenuRadioItem
              key={opcion.id}
              value={opcion.id}
              className={RENGLON}
              disabled={enCurso}
            >
              {opcion.nombre}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

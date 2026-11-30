'use client'

import { DropdownMenuCheckboxItem } from '@/shared/ui/dropdown-menu'
import { useConmutarElLive } from '@/shared/ui/proveedor-del-live'

// Alto de un renglón del menú: cómodo para el dedo en móvil, compacto con mouse.
const RENGLON = 'min-h-11 md:min-h-8'

// Modo Live: para mostrarle la pantalla a un cliente. Oculta los símbolos y los códigos de moneda en toda la app (los números se ven) y lo que los ajustes del Live de
// quien mira no muestran: conmutar navega y el servidor vuelve a dibujar. Es un ítem del menú del usuario, sin ícono y con su estado; quien no puede encenderlo no lo ve.
export function ItemDelLive() {
  const { live, puedeEncender, alternar } = useConmutarElLive()
  if (!puedeEncender) {
    return null
  }

  return (
    <DropdownMenuCheckboxItem
      className={RENGLON}
      checked={live}
      closeOnClick
      title="Ocultar los símbolos de moneda"
      onCheckedChange={alternar}
    >
      Modo Live
    </DropdownMenuCheckboxItem>
  )
}

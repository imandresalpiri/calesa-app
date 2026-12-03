'use client'

import { RadioIcon } from 'lucide-react'
import { DropdownMenuCheckboxItem } from '@/shared/ui/dropdown-menu'
import { useConmutarElLive } from '@/shared/ui/proveedor-del-live'

// Alto de un renglón del menú: cómodo para el dedo en móvil, compacto con mouse.
const RENGLON = 'min-h-11 md:min-h-8'

// Modo Live: para mostrarle la pantalla a un cliente. Oculta los símbolos y los códigos de moneda en toda la app (los números se ven) y lo que los ajustes del Live de
// quien mira no muestran: conmutar navega y el servidor vuelve a dibujar. Es una fila del menú del usuario, con su ícono y un interruptor que dice el estado (sigue
// siendo una casilla del menú para el lector); quien no puede encenderlo no la ve. La pista y el pulgar, en rem como el `<Switch>`.
export function ItemDelLive() {
  const { live, puedeEncender, alternar } = useConmutarElLive()
  if (!puedeEncender) {
    return null
  }

  return (
    <DropdownMenuCheckboxItem
      className={`group/live justify-between gap-2 pr-1.5 ${RENGLON}`}
      checked={live}
      closeOnClick
      sinIndicador
      title="Ocultar los símbolos de moneda"
      onCheckedChange={alternar}
    >
      <RadioIcon aria-hidden />
      <span className="flex-1 truncate">Modo Live</span>
      <span
        aria-hidden
        className="bg-input group-data-checked/live:bg-primary relative block h-[1.15rem] w-8 shrink-0 rounded-full transition"
      >
        <span className="bg-background absolute top-0.5 left-0.5 block size-4 rounded-full transition-transform group-data-checked/live:translate-x-[calc(100%-2px)]" />
      </span>
    </DropdownMenuCheckboxItem>
  )
}

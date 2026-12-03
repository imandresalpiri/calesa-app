'use client'

import { PlusIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { adelantarElAlta } from '../../alta/components/diferidos'
import { useAbrirNuevoLead } from '../../alta/hooks/use-panel-de-alta'

// «Nuevo lead» de la barra del listado (a la derecha, como el «Nuevo» de las otras listas): abre el alta de siempre (`?panel=nuevo-lead`, la que monta el shell). La página
// lo pasa sólo con `leads.crear`. La tecla `N` ya la atiende `<AltaDeLead>` del shell. Al llegar el puntero o el foco se pide el código del alta.
export function BotonNuevoLead() {
  const abrir = useAbrirNuevoLead()
  return (
    <Button
      type="button"
      className="h-11 md:h-9"
      onClick={abrir}
      onPointerEnter={adelantarElAlta}
      onFocus={adelantarElAlta}
    >
      <PlusIcon aria-hidden />
      Nuevo lead
    </Button>
  )
}

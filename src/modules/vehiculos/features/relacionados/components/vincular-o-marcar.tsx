'use client'

import { LinkIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { recordarQuienAbre } from '@/shared/ui/foco-de-quien-abre'
import { usePanelAgregarVehiculo } from '../../vinculo/hooks/use-panel-agregar-vehiculo'

// El botón principal del bloque «Vehículos» de la ficha del lead, en su cabecera y en su vacío (ahí con `nombre`) (con la cartera y `leads.editar`): abre el panel «Vincular o marcar un
// vehículo» (`?panel=agregar-vehiculo`). Sólo abre: el panel, la URL y la vuelta del foco son de `GestionDelLead`, que devuelve el foco acá.
export function VincularOMarcar({ nombre }: { nombre?: string }) {
  const panel = usePanelAgregarVehiculo({ soloAbrir: true })
  return (
    <Button
      type="button"
      size="sm"
      className="min-h-11 md:min-h-8"
      aria-label={nombre}
      onClick={() => {
        recordarQuienAbre()
        panel.abrir()
      }}
    >
      <LinkIcon aria-hidden />
      Vincular o marcar
    </Button>
  )
}

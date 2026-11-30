'use client'

import { Button } from '@/shared/ui/button'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import type { EleccionDeLoQueFalta, LoQueFalta } from '../../../entities/obligatorios-al-cotizar'

const TEXTO_DEL_BOTON: Readonly<Record<Exclude<LoQueFalta, 'titulo'>, string>> = {
  lead: 'Elegir el cliente',
  vehiculo: 'Elegir el vehículo',
}

function BotonDeElegir({
  panel,
  que,
  texto,
}: {
  panel: string
  que: Exclude<LoQueFalta, 'titulo'>
  texto: string | undefined
}) {
  const abrir = usePanelPorUrl(panel).abrir
  return (
    <Button
      variant="outline"
      className="min-h-11 justify-self-start md:min-h-8"
      // Como «Guardar»: el foco no sale de una celda abierta (un clic afuera descartaría lo que no es un número).
      onMouseDown={(evento) => {
        evento.preventDefault()
      }}
      onClick={() => {
        abrir()
      }}
    >
      {texto ?? TEXTO_DEL_BOTON[que]}
    </Button>
  )
}

// La salida de «Para guardar, elige el cliente…»: el botón que abre el panel de lo que falta (`?panel=cliente` o `?panel=vehiculo`; los nombres los pasa `src/app`), o, sin
// permiso para ver leads o vehículos de ese origen, a quién pedirlo (`docs/UX.md` › «Cotizar»). **El título no tiene botón**: se escribe en el panel del vehículo, que abre la
// tarjeta del vehículo de arriba de la hoja («Selecciona un vehículo o escribe el título»); el motivo de «Guardar» lo dice.
export function ElegirLoQueFalta({
  que,
  eleccion,
}: {
  que: LoQueFalta
  eleccion: EleccionDeLoQueFalta
}) {
  if (que === 'titulo') {
    return null
  }
  if ('pedido' in eleccion) {
    return <p className="text-(length:--text-sm) text-(--color-ink-soft)">{eleccion.pedido}</p>
  }
  return <BotonDeElegir panel={eleccion.panel} que={que} texto={eleccion.texto} />
}

'use client'

import { Panel } from '@xyflow/react'
import { LayoutGridIcon, PlusIcon } from 'lucide-react'
import { useId, type ComponentType } from 'react'
import { Button } from '@/shared/ui/button'
import { ControlesDelZoom } from './controles-del-zoom'

type Accion = { alPulsar: () => void; motivo: string | null }

type Props = {
  // Nulos en lectura (sin el área `fases`): quien sólo mira no ve ni «Nueva fase» ni «Ordenar solo», ni apagados.
  nuevaFase: Accion | null
  ordenarSolo: Accion | null
  // La línea de estado (sin conexión, celular, la lista cortada), o nada: su alto está reservado.
  estado: string | null
  sinAnimar: () => boolean
}

// Lo que se ve primero, flotando arriba a la izquierda del lienzo: «Nueva fase» (nace en el centro de la vista), «Ordenar solo» (todas al acomodo automático,
// con «Deshacer»), los controles del zoom propios y en español («Acercar», «Alejar», «Ver todo el flujo») y, debajo, una línea de estado de alto reservado.
// Un botón apagado dice su motivo en su descripción; en lectura los dos no se dibujan y quedan sólo los controles del zoom.
export function BarraDelLienzo({ nuevaFase, ordenarSolo, estado, sinAnimar }: Props) {
  const idNueva = useId()
  const idOrdenar = useId()
  return (
    <Panel position="top-left" className="m-2! grid max-w-[calc(100%-1rem)] gap-1">
      <div
        role="toolbar"
        aria-label="Herramientas del diagrama"
        className="flex flex-wrap items-center gap-1 rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-1 shadow-(--shadow-sm)"
      >
        {nuevaFase && ordenarSolo ? (
          <>
            <BotonDeLaBarra
              id={idNueva}
              accion={nuevaFase}
              Icono={PlusIcon}
              texto="Nueva fase"
              principal
            />
            <BotonDeLaBarra
              id={idOrdenar}
              accion={ordenarSolo}
              Icono={LayoutGridIcon}
              texto="Ordenar solo"
            />
            <span aria-hidden className="mx-0.5 h-6 w-px bg-(--color-line)" />
          </>
        ) : null}
        <ControlesDelZoom sinAnimar={sinAnimar} />
      </div>
      <p
        role="status"
        className="min-h-[1lh] truncate px-1 text-(length:--text-xs) text-(--color-ink-soft)"
      >
        {estado ?? ''}
      </p>
    </Panel>
  )
}

// Un botón de la barra con su motivo (apagado) en su descripción, que se lee y no se ve.
function BotonDeLaBarra({
  id,
  accion,
  Icono,
  texto,
  principal = false,
}: {
  id: string
  accion: Accion
  Icono: ComponentType<{ 'aria-hidden'?: boolean }>
  texto: string
  principal?: boolean
}) {
  return (
    <>
      <Button
        size="sm"
        {...(principal ? {} : { variant: 'outline' as const })}
        className="h-11 md:h-8"
        disabled={accion.motivo !== null}
        aria-describedby={accion.motivo === null ? undefined : id}
        title={accion.motivo ?? undefined}
        onClick={accion.alPulsar}
      >
        <Icono aria-hidden />
        {texto}
      </Button>
      {accion.motivo === null ? null : (
        <span id={id} className="sr-only">
          {accion.motivo}
        </span>
      )}
    </>
  )
}

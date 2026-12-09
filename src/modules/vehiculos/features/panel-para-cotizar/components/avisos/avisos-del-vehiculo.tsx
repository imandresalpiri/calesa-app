'use client'

import { CircleAlertIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { useRevisionAlAbrir } from '@/shared/ui/use-revision-al-abrir'
import {
  botonDeLosAvisos,
  SIN_AVISOS,
  type AvisoDelVehiculo,
  type TonoDeLosAvisos,
} from '../../../../entities/avisos-del-vehiculo'
import { PANEL_DE_AVISOS } from '../../claves'
import { ModalDeAvisosDelVehiculoDiferido } from './diferidos'

type Props = {
  avisos: readonly AvisoDelVehiculo[]
  // «La ganamos» de una subasta cerrada: el mover de logística en su modo, que arma `src/app`.
  hrefLaGanamos: string | null
}

const TONO: Record<TonoDeLosAvisos, string> = {
  peligro: 'border-(--color-peligro) bg-(--color-peligro-soft) text-(--color-peligro-ink)',
  aviso: 'border-(--color-aviso) bg-(--color-aviso-soft) text-(--color-aviso-ink)',
  neutro: 'border-(--color-line) bg-(--color-surface) text-(--color-ink-soft)',
}

// Los avisos del vehículo de la hoja (docs/GLOSARIO.md › «Avisos del vehículo»), a la derecha de la barra y dentro de la caja de alto fijo de la tarjeta: un
// botón con el de más peso que abre su modal (`?panel=avisos-del-vehiculo`). Llegue o no un aviso, la tarjeta y la hoja no se mueven. «Cotizar igual» lo deja
// neutro para esta hoja (`src/app` lo monta con la `key` del vehículo). Sin avisos no hay botón, pero sigue montado: el modal abierto dice que ya no hay, y
// abierto así desde la URL se cierra con un aviso.
export function AvisosDelVehiculo({ avisos, hrefLaGanamos }: Props) {
  const [cotizarIgual, setCotizarIgual] = useState(false)
  const panel = usePanelPorUrl(PANEL_DE_AVISOS)
  const rechazada = useRevisionAlAbrir(
    panel.abierto ? PANEL_DE_AVISOS : null,
    avisos.length === 0 ? SIN_AVISOS : null,
    panel.cerrar,
  )
  const abierto = panel.abierto && !rechazada
  const montado = useAbiertoAlgunaVez(abierto)
  const boton = useRef<HTMLButtonElement>(null)
  // Al pasar al panel del vehículo el foco lo toma el panel.
  const alPanel = useRef(false)
  const rotulo = botonDeLosAvisos(avisos, cotizarIgual)
  return (
    <>
      {rotulo === null ? null : (
        <button
          ref={boton}
          type="button"
          data-avisos-del-vehiculo={rotulo.tono}
          aria-haspopup="dialog"
          onClick={() => {
            panel.abrir()
          }}
          className={`flex max-w-36 shrink-0 items-center gap-1.5 rounded-(--radius-card) border px-3 text-left text-(length:--text-sm) leading-tight font-medium transition outline-none hover:brightness-95 focus-visible:shadow-(--shadow-focus) ${TONO[rotulo.tono]}`}
        >
          <CircleAlertIcon aria-hidden className="size-4 shrink-0" />
          <span className="line-clamp-2 min-w-0">{rotulo.texto}</span>
        </button>
      )}
      {montado ? (
        <ModalDeAvisosDelVehiculoDiferido
          abierto={abierto}
          alCerrar={panel.cerrar}
          avisos={avisos}
          hrefLaGanamos={hrefLaGanamos}
          alCotizarIgual={() => {
            setCotizarIgual(true)
            panel.cerrar()
          }}
          alPasarAlPanel={() => {
            alPanel.current = true
          }}
          focoAlCerrar={() => {
            const alPanelDelVehiculo = alPanel.current
            alPanel.current = false
            return alPanelDelVehiculo ? false : (boton.current ?? true)
          }}
        />
      ) : null}
    </>
  )
}

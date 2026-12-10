'use client'

import type { ComponentProps } from 'react'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useApertura } from '@/shared/ui/use-apertura'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { useRevisionAlAbrir } from '@/shared/ui/use-revision-al-abrir'
import { useUltimo } from '@/shared/ui/use-ultimo'
import { CLAVE_DE_REVISION, PANEL_DE_RESTAURAR } from '../hooks/urls-de-revisiones'
import { ConfirmarRestaurarDiferido } from './diferidos'

type Props = {
  puede: boolean
  cotizacionId: string
  numero: number
  // El panel al que se vuelve si se cancela (la lista de revisiones de la guardada); sin él, se cierra.
  volverA?: string
  alCambiar?: () => void
  focoAlCerrar?: ComponentProps<typeof ConfirmarRestaurarDiferido>['focoAlCerrar']
}

const idDe = (texto: string | null) => {
  const n = Number(texto)
  return Number.isInteger(n) && n > 0 ? n : null
}

const SIN_NADA = () => undefined

// La confirmación de «Restaurar esta…» en la URL (`?panel=restaurar-revision&revision=<id>`). Se revisa al llegar: sin poder restaurar, o sin una revisión que
// nombrar, no se abre.
export function RestaurarRevision({
  puede,
  cotizacionId,
  numero,
  volverA,
  alCambiar = SIN_NADA,
  focoAlCerrar,
}: Props) {
  const claves = [CLAVE_DE_REVISION]
  const url = usePanelPorUrl(PANEL_DE_RESTAURAR, claves, { volverA: volverA ?? null })
  const sinVolver = usePanelPorUrl(PANEL_DE_RESTAURAR, claves)
  const revision = idDe(url.valor(CLAVE_DE_REVISION))
  const motivo = !puede
    ? 'No puedes restaurar esta cotización.'
    : revision === null
      ? 'Esa revisión ya no está.'
      : null
  const apertura = useApertura(url.abierto)
  const rechazada = useRevisionAlAbrir(
    url.abierto ? `${String(apertura)}:${String(revision)}` : null,
    motivo,
    sinVolver.cerrar,
  )
  const abierto = url.abierto && !rechazada && motivo === null
  const montar = useAbiertoAlgunaVez(abierto)
  // Al cerrarse, la URL ya no nombra la revisión: el diálogo conserva la que tenía mientras se va (y devuelve el foco).
  const nombrada = useUltimo(revision)
  return montar && nombrada !== null ? (
    <ConfirmarRestaurarDiferido
      abierto={abierto}
      alCerrar={url.cerrar}
      alRestaurada={sinVolver.cerrar}
      alCambiar={alCambiar}
      cotizacionId={cotizacionId}
      numero={numero}
      revision={nombrada}
      focoAlCerrar={focoAlCerrar}
    />
  ) : null
}

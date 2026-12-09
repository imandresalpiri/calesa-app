'use client'

import { useEffect, useRef } from 'react'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useApertura } from '@/shared/ui/use-apertura'
import { useRevisionAlAbrir } from '@/shared/ui/use-revision-al-abrir'
import { useUltimo } from '@/shared/ui/use-ultimo'
import type { Embudo } from '../../../entities/embudo'
import type { FilaDeLead } from '../../../entities/listado'
import { motivoParaNoAbrirLosEmbudos } from '../../../entities/modal-de-embudos'
import { ModalDeEmbudosDelLeadDiferido } from '../../oportunidades/components/diferidos'
import type { PanelDeEmbudosDelLead } from '../../oportunidades/hooks/use-panel-de-embudos-del-lead'
import type { PistasDeLaPagina } from '../hooks/use-pistas-de-la-pagina'

type Props = {
  panel: PanelDeEmbudosDelLead
  filas: readonly FilaDeLead[]
  embudos: readonly Embudo[]
  pistas: Pick<PistasDeLaPagina, 'datosDe' | 'releer'>
}

// Al cerrar (✕, Esc o «atrás»), la tarjeta del lead se relee: lo que se movió en el modal se ve en su pista.
function useReleerAlCerrar(
  abierto: boolean,
  leadId: string | null,
  releer: (id: string) => unknown,
) {
  const abiertoCon = useRef<string | null>(null)
  useEffect(() => {
    if (abierto) {
      abiertoCon.current = leadId
      return
    }
    if (abiertoCon.current !== null) {
      void releer(abiertoCon.current)
      abiertoCon.current = null
    }
  }, [abierto, leadId, releer])
}

// Cada apertura se revisa al llegar: un lead que no está en la página no abre (se avisa y la URL se limpia).
function useAperturaRevisada(panel: PanelDeEmbudosDelLead, filas: readonly FilaDeLead[]) {
  const apertura = useApertura(panel.abierto)
  const clave = panel.abierto ? `${String(apertura)}:${panel.leadId ?? ''}` : null
  const motivo = panel.abierto
    ? motivoParaNoAbrirLosEmbudos(
        panel.leadId,
        filas.map((f) => f.id),
      )
    : null
  const rechazada = useRevisionAlAbrir(clave, motivo, panel.cerrar)
  return { apertura, abierto: panel.abierto && !rechazada }
}

// «+N embudos» de las tarjetas, montado una vez para la lista: el modal con el bloque «Oportunidades» del lead de `?para=`. El foco vuelve a
// «+N embudos» de esa tarjeta.
export function EmbudosDelLeadDeLaLista({ panel, filas, embudos, pistas }: Props) {
  const { apertura, abierto } = useAperturaRevisada(panel, filas)
  const lead = useUltimo(abierto ? (filas.find((f) => f.id === panel.leadId) ?? null) : null)
  const montar = useAbiertoAlgunaVez(abierto)
  useReleerAlCerrar(abierto, lead?.id ?? null, pistas.releer)
  if (!montar || !lead) {
    return null
  }
  return (
    <ModalDeEmbudosDelLeadDiferido
      key={apertura}
      abierto={abierto}
      alCerrar={panel.cerrar}
      lead={{ id: lead.id, nombre: lead.nombre }}
      embudos={embudos}
      embudoDeLaPista={pistas.datosDe(lead)?.pista?.embudoId ?? null}
      focoAlCerrar={() =>
        document.querySelector<HTMLElement>(`[data-embudos-del-lead="${lead.id}"]`) ?? true
      }
    />
  )
}

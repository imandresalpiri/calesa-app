'use client'

import { createContext, useContext, useId, type ReactNode } from 'react'
import type { Embudo, EtapaGuardada } from '../../../entities/embudo'
import type { FilaDeLead } from '../../../entities/listado'
import { INSTRUCCIONES_DE_LA_PISTA, type PistaDeLaTarjeta } from '../../../entities/pista-de-etapas'
import { MovidaConMotivo } from '../../oportunidades/components/movida-con-motivo'
import { usePanelDeEmbudosDelLead } from '../../oportunidades/hooks/use-panel-de-embudos-del-lead'
import { usePanelDeMovida } from '../../oportunidades/hooks/use-panel-de-movida'
import { usePistasDeLaPagina, type PistasDeLaPagina } from '../hooks/use-pistas-de-la-pagina'
import { EmbudosDelLeadDeLaLista } from './embudos-del-lead-de-la-lista'

type Pistas = Omit<PistasDeLaPagina, 'anuncio'> & {
  embudos: readonly Embudo[]
  // El id del texto de instrucciones (uno por lista): lo nombra cada pista que se mueve.
  instrucciones: string
  // Ir a una etapa perdida pregunta el motivo (`?panel=mover-oportunidad`), con el modal montado una vez para la lista.
  pedirMotivo: (pista: PistaDeLaTarjeta, etapa: EtapaGuardada) => void
  // «+N embudos»: el modal con los embudos del lead (`?panel=embudos-del-lead&para=<leadId>`).
  abrirEmbudos: (leadId: string) => void
}

const ContextoDePistas = createContext<Pistas | null>(null)

// Las pistas de la página, para la fila de la oportunidad de cada tarjeta.
export function usePistas(): Pistas {
  const pistas = useContext(ContextoDePistas)
  if (!pistas) {
    throw new Error('usePistas va dentro de <PistasDelListado>.')
  }
  return pistas
}

type Props = { filas: readonly FilaDeLead[]; embudos: readonly Embudo[]; children: ReactNode }

// Las pistas de etapas de las tarjetas de la página y lo que se monta una vez para todas: la región que anuncia (una sola, no una por
// tarjeta), el texto de instrucciones, el modal del motivo de una perdida, que busca la oportunidad entre las pistas de la página, y el de los
// embudos de un lead.
export function PistasDelListado({ filas, embudos, children }: Props) {
  const { anuncio, ...pistas } = usePistasDeLaPagina(filas)
  const panel = usePanelDeMovida()
  const embudosDelLead = usePanelDeEmbudosDelLead()
  const instrucciones = useId()

  // La fila y la pista de una oportunidad de la página, con las etapas de su embudo.
  function buscar(oportunidadId: string) {
    for (const lead of filas) {
      const pista = pistas.datosDe(lead)?.pista
      if (pista?.id === oportunidadId) {
        const etapas = embudos.find((e) => e.id === pista.embudoId)?.etapas ?? []
        return { lead, pista, etapas }
      }
    }
    return null
  }

  const valor: Pistas = {
    ...pistas,
    embudos,
    instrucciones,
    pedirMotivo: (pista, etapa) => {
      panel.pedir(pista, etapa)
    },
    abrirEmbudos: embudosDelLead.abrir,
  }
  return (
    <ContextoDePistas value={valor}>
      {children}
      <p role="status" className="sr-only">
        {anuncio}
      </p>
      <p id={instrucciones} hidden>
        {INSTRUCCIONES_DE_LA_PISTA}
      </p>
      <MovidaConMotivo
        panel={panel}
        buscar={(id) => {
          const hallada = buscar(id)
          return hallada
            ? {
                id,
                titulo: hallada.pista.titulo,
                etapaId: hallada.pista.etapaId,
                etapas: hallada.etapas,
              }
            : null
        }}
        alMover={async (id, etapaId, motivo) => {
          const hallada = buscar(id)
          const etapa = hallada?.etapas.find((e) => e.id === etapaId)
          return hallada && etapa ? pistas.moverA({ ...hallada, etapa, motivo }) : false
        }}
      />
      <EmbudosDelLeadDeLaLista
        panel={embudosDelLead}
        filas={filas}
        embudos={embudos}
        pistas={pistas}
      />
    </ContextoDePistas>
  )
}

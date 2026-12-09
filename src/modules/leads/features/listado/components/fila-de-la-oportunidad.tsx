'use client'

import type { EtapaGuardada } from '../../../entities/embudo'
import type { FilaDeLead } from '../../../entities/listado'
import {
  motivoParaNoMoverLaPista,
  otrosEmbudos,
  textoDeOtrosEmbudos,
  type PistaDeLaTarjeta,
} from '../../../entities/pista-de-etapas'
import { MenuMoverA } from '../../oportunidades/components/menu-mover-a'
import { PistaDeEtapas } from '../../oportunidades/components/pista-de-etapas'
import { usePistas } from './pistas-del-listado'
import type { ParaMarcar } from './tipos'

type Props = {
  lead: FilaDeLead
  // `leads.editar` (`marcar.edicion.editar`, como si estuviera en la cartera: la fila lo combina con la del lead) y «+ Oportunidad», el
  // «Nueva oportunidad…» del «⋯» (`marcar.alAccion`, `?panel=oportunidad-rapida`).
  marcar: Pick<ParaMarcar, 'edicion' | 'alAccion'>
}

// Una línea, del mismo alto con pista o sin ella: ninguna tarjeta mide distinto. Un clic acá no abre la ficha (`data-no-abre`). «+ Oportunidad»
// va en texto, sin icono: son 3 nodos menos en cada tarjeta sin abierta (`e2e/leads-escala.spec.ts`).
const FILA =
  'flex min-h-[44px] min-w-0 items-center gap-2 overflow-hidden text-(length:--text-sm) whitespace-nowrap md:min-h-8'

function SinOportunidad({ lead, marcar }: Props) {
  const { alAccion } = marcar
  const puedeCrear = lead.enCartera && marcar.edicion.editar
  return (
    <div data-no-abre className={FILA}>
      <span className="min-w-0 truncate text-(--color-ink-soft)">Sin oportunidad abierta</span>
      {puedeCrear && alAccion !== null ? (
        <button
          type="button"
          onClick={() => {
            alAccion('oportunidad', lead.id)
          }}
          aria-label={`Nueva oportunidad para ${lead.nombre}`}
          className="inline-flex min-h-11 shrink-0 items-center rounded-(--radius-md) px-2 text-(--color-ink) outline-none hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) md:min-h-8"
        >
          + Oportunidad
        </button>
      ) : null}
    </div>
  )
}

// La oportunidad abierta del lead en su tarjeta (`/leads` › Tarjetas): el embudo, la pista de etapas y la etapa actual. Quien tiene el lead
// en la cartera y `leads.editar` la mueve arrastrando el punto, con el teclado o, bajo 36 rem, con «Mover a…»; si no, la pista es de sólo
// lectura y el motivo va en `title`. Si no se pudieron leer las etapas de su embudo, se dice con texto.
export function FilaDeLaOportunidad({ lead, marcar }: Props) {
  const pistas = usePistas()
  const puedeEditar = marcar.edicion.editar
  const pista = pistas.datosDe(lead)?.pista ?? null
  if (pista === null) {
    return <SinOportunidad lead={lead} marcar={marcar} />
  }
  const etapas = pistas.embudos.find((e) => e.id === pista.embudoId)?.etapas ?? null
  const motivo = motivoParaNoMoverLaPista({ enCartera: lead.enCartera, puedeEditar, etapas })
  const enCurso = pistas.ocupada === pista.id
  const alElegir = (etapa: EtapaGuardada) => {
    elegir(pistas, { lead, pista, etapa, etapas: etapas ?? [] })
  }
  return (
    <div data-no-abre data-pista-del-lead={lead.id} title={motivo ?? undefined} className={FILA}>
      <span className="hidden max-w-[30%] min-w-0 truncate text-(--color-ink-soft) @min-[28rem]:block">
        {pista.embudoNombre}
      </span>
      {etapas ? (
        <PistaDeEtapas
          pista={pista}
          etapas={etapas}
          puedeMover={motivo === null}
          ocupada={enCurso}
          instrucciones={pistas.instrucciones}
          alElegir={alElegir}
          anunciar={pistas.anunciar}
        />
      ) : null}
      <span className="min-w-0 flex-none truncate font-medium text-(--color-ink)">
        {pista.etapaNombre}
      </span>
      <OtrosEmbudos lead={lead} />
      {motivo === null && etapas ? (
        <MenuMoverA
          id={pista.id}
          titulo={pista.titulo}
          etapas={etapas}
          actual={pista.etapaId}
          enCurso={enCurso}
          alMover={(etapaId) => {
            const etapa = etapas.find((e) => e.id === etapaId)
            return etapa
              ? pistas.moverA({ lead, pista, etapa, motivo: null, etapas })
              : Promise.resolve(false)
          }}
          alPedirMotivo={(etapa) => {
            pistas.pedirMotivo(pista, etapa)
          }}
          sinIcono
          className="ml-auto hidden @max-[36rem]:inline-flex"
        />
      ) : null}
    </div>
  )
}

// «+N embudos ▸»: en cuántos embudos más tiene una abierta (sólo en la cartera: afuera el modal no tendría nada que mostrar). Abre sus embudos en un
// modal; el foco vuelve acá al cerrarlo.
function OtrosEmbudos({ lead }: { lead: FilaDeLead }) {
  const pistas = usePistas()
  const datos = pistas.datosDe(lead)
  const texto = lead.enCartera
    ? textoDeOtrosEmbudos(otrosEmbudos(datos?.embudosConAbierta ?? 0, datos?.pista ?? null))
    : null
  if (texto === null) {
    return null
  }
  return (
    <button
      type="button"
      data-embudos-del-lead={lead.id}
      aria-label={`${texto}: ver las oportunidades de ${lead.nombre}`}
      onClick={() => {
        pistas.abrirEmbudos(lead.id)
      }}
      className="inline-flex min-h-11 shrink-0 items-center rounded-(--radius-md) px-1.5 text-(--color-ink-soft) outline-none hover:bg-(--color-surface-3) hover:text-(--color-ink) focus-visible:shadow-(--shadow-focus) md:min-h-8"
    >
      {`${texto} ▸`}
    </button>
  )
}

// Soltar o Enter sobre otra etapa: una perdida pregunta el motivo; las demás se mueven.
function elegir(
  pistas: ReturnType<typeof usePistas>,
  movida: {
    lead: FilaDeLead
    pista: PistaDeLaTarjeta
    etapa: EtapaGuardada
    etapas: readonly EtapaGuardada[]
  },
) {
  if (movida.etapa.esPerdida) {
    pistas.pedirMotivo(movida.pista, movida.etapa)
    return
  }
  void pistas.moverA({ ...movida, motivo: null })
}

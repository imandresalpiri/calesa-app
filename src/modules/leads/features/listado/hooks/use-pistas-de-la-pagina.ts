'use client'

import { useAction } from 'next-safe-action/hooks'
import { useRef, useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { avisarConDeshacer, avisarError } from '@/shared/ui/toasts'
import { leerTarjetaDelLead } from '../../../composicion.client'
import type { EtapaGuardada } from '../../../entities/embudo'
import type { FilaDeLead } from '../../../entities/listado'
import { accionesDelRechazo } from '../../../entities/oportunidad-unica'
import {
  pistaEnLaEtapa,
  textoDeMovida,
  type PistaDeLaTarjeta,
} from '../../../entities/pista-de-etapas'
import type { DatosDeTarjeta } from '../../../entities/tarjeta-de-lead'
import { MENSAJE_DE_VALIDACION } from '../../ficha/resultado'
import { moverOportunidad } from '../../oportunidades/actions/mover-oportunidad'

type Lead = Pick<FilaDeLead, 'id' | 'tarjeta'>
type Locales = ReadonlyMap<string, DatosDeTarjeta | null>

// Lo que trajo el servidor de la página, por lo que la pista dibuja: si cambia (`router.refresh()`, volver a la pestaña), lo local se olvida.
const firmaDe = (filas: readonly FilaDeLead[]) =>
  filas
    .map((f) => {
      const t = f.tarjeta
      return `${f.id}:${t?.pista?.id ?? ''}:${t?.pista?.etapaId ?? ''}:${String(t?.embudosConAbierta ?? 0)}:${String(t?.oportunidadesAbiertas ?? 0)}`
    })
    .join('|')

const SIN_LOCALES: Locales = new Map()

// Lo que se ve de cada tarjeta: lo local (lo que se movió y lo que se releyó) encima de lo que trajo el servidor, que se olvida si su página
// cambia. Una relectura que llega después de otro pedido sobre el mismo lead se descarta (un número de pedido por lead).
function useTarjetasLocales(filas: readonly FilaDeLead[]) {
  const firma = firmaDe(filas)
  const [sembrada, setSembrada] = useState(firma)
  const [locales, setLocales] = useState<Locales>(SIN_LOCALES)
  const pedidos = useRef(new Map<string, number>())
  if (sembrada !== firma) {
    setSembrada(firma)
    setLocales(SIN_LOCALES)
  }

  function datosDe(lead: Lead): DatosDeTarjeta | null {
    return locales.has(lead.id) ? (locales.get(lead.id) ?? null) : lead.tarjeta
  }

  function poner(leadId: string, datos: DatosDeTarjeta | null) {
    setLocales((antes) => new Map(antes).set(leadId, datos))
  }

  // Un pedido nuevo sobre el lead: lo que vuelva de uno anterior ya no vale.
  function pedir(leadId: string) {
    const numero = (pedidos.current.get(leadId) ?? 0) + 1
    pedidos.current.set(leadId, numero)
    return () => pedidos.current.get(leadId) === numero
  }

  async function releer(leadId: string) {
    const vigente = pedir(leadId)
    const leida = await leerTarjetaDelLead(leadId).catch(() => null)
    // Si falla o ya no se ve, queda lo que hay: la próxima lectura de la página lo pone al día.
    if (leida?.ok && leida.data !== null && vigente()) {
      poner(leadId, leida.data)
    }
  }

  return { datosDe, poner, pedir, releer }
}

// Una movida desde la pista o «Mover a…»: la oportunidad de la pista del lead, a `etapa`. `etapas` son las de su embudo (para «Deshacer»).
export type MovidaDeLaPista = {
  lead: Lead
  pista: PistaDeLaTarjeta
  etapa: EtapaGuardada
  motivo: string | null
  etapas: readonly EtapaGuardada[]
}

// Lo de la tarjeta de cada lead de la página y mover su pista. Mover se ve al instante y usa la misma action que la ficha (con la etapa que
// se tenía en pantalla); si sale bien, ofrece «Deshacer» (de vuelta, con la etapa nueva como esperada) y relee esa tarjeta
// (`leads_de_la_pagina([id])`), sin recargar la página; si falla, vuelve a lo que se veía, avisa y relee. Cada oportunidad en vuelo queda
// ocupada hasta que vuelve la suya (varias tarjetas pueden mover a la vez).
export function usePistasDeLaPagina(filas: readonly FilaDeLead[]) {
  const tarjetas = useTarjetasLocales(filas)
  const [ocupadas, setOcupadas] = useState<ReadonlySet<string>>(() => new Set())
  const [anuncio, setAnuncio] = useState('')
  const mover = useAction(moverOportunidad)

  function ocupar(id: string, enVuelo: boolean) {
    setOcupadas((antes) => {
      const despues = new Set(antes)
      if (enVuelo) {
        despues.add(id)
      } else {
        despues.delete(id)
      }
      return despues
    })
  }

  // Mueve y dice si se movió. `antes` es lo que se ve (por defecto, lo de este render); si falla, la tarjeta vuelve a eso y se relee.
  async function enviar(
    { lead, pista, etapa, motivo }: Omit<MovidaDeLaPista, 'etapas'>,
    antes = tarjetas.datosDe(lead),
  ) {
    tarjetas.pedir(lead.id)
    ocupar(pista.id, true)
    if (antes) {
      tarjetas.poner(lead.id, { ...antes, pista: pistaEnLaEtapa(pista, etapa) })
    }
    const envio = await enviarAccion(
      mover.executeAsync({
        id: pista.id,
        etapaEsperada: pista.etapaId,
        etapa: etapa.id,
        motivoPerdida: motivo,
      }),
      MENSAJE_DE_VALIDACION,
    )
    ocupar(pista.id, false)
    if (!envio.ok) {
      tarjetas.poner(lead.id, antes)
      avisarError(envio.error, accionesDelRechazo(lead.id, envio))
      void tarjetas.releer(lead.id)
      return false
    }
    void tarjetas.releer(lead.id)
    return true
  }

  async function moverA(movida: MovidaDeLaPista) {
    const { lead, pista, etapa, etapas } = movida
    const antes = tarjetas.datosDe(lead)
    if (!(await enviar(movida, antes))) {
      return false
    }
    const texto = textoDeMovida(pista.titulo, etapa.nombre)
    setAnuncio(texto)
    const original = etapas.find((e) => e.id === pista.etapaId)
    const enLaNueva = pistaEnLaEtapa(pista, etapa)
    // «Deshacer» parte de lo que quedó a la vista (la movida), no de lo de antes: si falla, vuelve ahí.
    avisarConDeshacer(texto, () => {
      if (original) {
        void enviar(
          { lead, pista: enLaNueva, etapa: original, motivo: null },
          antes ? { ...antes, pista: enLaNueva } : null,
        )
      }
    })
    return true
  }

  return {
    datosDe: tarjetas.datosDe,
    releer: tarjetas.releer,
    moverA,
    ocupada: (id: string) => ocupadas.has(id),
    anuncio,
    anunciar: setAnuncio,
  }
}

export type PistasDeLaPagina = ReturnType<typeof usePistasDeLaPagina>

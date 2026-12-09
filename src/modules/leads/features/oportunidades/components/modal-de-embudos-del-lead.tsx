'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { EstadoError } from '@/shared/ui/estados'
import { Modal } from '@/shared/ui/modal'
import type { Embudo } from '../../../entities/embudo'
import { embudoInicialDelModal, salidasALaFicha } from '../../../entities/modal-de-embudos'
import { rutaDeLasOportunidadesDe } from '../../../entities/oportunidad-rapida'
import type { PaginaDeOportunidadesDelLead } from '../../../entities/repositorios-de-oportunidades'
import { useBloqueDeOportunidades } from '../hooks/use-bloque-de-oportunidades'
import { useLecturaDelBloque } from '../hooks/use-lectura-del-bloque'
import { CuerpoDelBloque } from './cuerpo-del-bloque'
import { EsqueletoDeOportunidades } from './esqueleto-de-oportunidades'

type Props = {
  abierto: boolean
  alCerrar: () => void
  lead: { id: string; nombre: string }
  // Los embudos de quien mira (los trajo la página).
  embudos: readonly Embudo[]
  // El embudo de la pista de la tarjeta: el modal abre en otro con una abierta, si hay.
  embudoDeLaPista: string | null
  focoAlCerrar: () => HTMLElement | boolean
}

// El bloque, ya leído: mover y eliminar con «Deshacer» funcionan acá; «Nueva», «Editar» y soltar en una perdida llevan a la ficha con ese panel
// abierto (ningún modal abre otro).
function BloqueEnElModal({
  leadId,
  pagina,
  embudos,
  embudoDeLaPista,
}: {
  leadId: string
  pagina: PaginaDeOportunidadesDelLead
  embudos: readonly Embudo[]
  embudoDeLaPista: string | null
}) {
  const router = useRouter()
  const bloque = useBloqueDeOportunidades({
    leadId,
    inicial: pagina.oportunidades,
    hayMas: pagina.hayMas,
    embudos,
    embudoRecordado: embudoInicialDelModal(pagina.abiertasPorEmbudo, embudoDeLaPista),
  })
  const ir = (ruta: string) => {
    router.push(ruta as Route)
  }
  return (
    <CuerpoDelBloque
      leadId={leadId}
      embudos={embudos}
      puedoCrear={pagina.puedoCrear}
      bloque={bloque}
      salidas={{
        alNueva: () => {
          ir(salidasALaFicha.nueva(leadId))
        },
        alEditar: (id) => {
          ir(salidasALaFicha.editar(leadId, id))
        },
        alPedirMotivo: (o, etapa) => {
          ir(salidasALaFicha.perdida(leadId, o.id, etapa.id))
        },
      }}
    />
  )
}

// «+N embudos» de la tarjeta de un lead (`?panel=embudos-del-lead&para=<leadId>`): el bloque «Oportunidades» de la ficha, con todos sus embudos,
// leído al abrir. Al pie, «Abrir ficha»; «Ver en el embudo» va en el «⋯» del bloque.
export function ModalDeEmbudosDelLead({ abierto, alCerrar, lead, embudos, ...resto }: Props) {
  const { lectura, reintentar } = useLecturaDelBloque(lead.id, abierto)
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={`Oportunidades de «${lead.nombre}»`}
      ancho="grande"
      focoAlCerrar={resto.focoAlCerrar}
      pie={
        <Link
          href={rutaDeLasOportunidadesDe(lead.id) as Route}
          className="inline-flex min-h-11 items-center text-(length:--text-sm) font-medium text-(--color-primario) underline-offset-2 hover:underline md:min-h-8"
        >
          Abrir ficha
        </Link>
      }
    >
      {lectura.tipo === 'leyendo' ? <EsqueletoDeOportunidades /> : null}
      {lectura.tipo === 'error' ? (
        <EstadoError
          titulo="No pudimos leer las oportunidades."
          alReintentar={reintentar}
          compacto
        />
      ) : null}
      {lectura.tipo === 'leida' ? (
        <BloqueEnElModal
          leadId={lead.id}
          pagina={lectura.pagina}
          embudos={embudos}
          embudoDeLaPista={resto.embudoDeLaPista}
        />
      ) : null}
    </Modal>
  )
}

'use client'

import type { Embudo } from '../../../entities/embudo'
import type { Oportunidad, OportunidadDelLead } from '../../../entities/oportunidad'
import { abiertasDeLoCargado, type AbiertaEnEmbudo } from '../../../entities/oportunidad-unica'
import { RefrescarAlVolver } from '../../ficha/components/refrescar-al-volver'
import { useBloqueDeOportunidades } from '../hooks/use-bloque-de-oportunidades'
import { usePanelDeMovida } from '../hooks/use-panel-de-movida'
import { usePanelDeOportunidad } from '../hooks/use-panel-de-oportunidad'
import { CuerpoDelBloque } from './cuerpo-del-bloque'
import { MovidaDeLaFicha } from './movida-de-la-ficha'
import { PanelDeOportunidad } from './panel-de-oportunidad'

// Con un panel o un modal abierto el bloque no se vuelve a leer solo (reiniciaría lo escrito).
const hayPanelAbierto = (nueva: boolean, editando: unknown, movida: boolean) =>
  nueva || editando !== null || movida

type Props = {
  leadId: string
  inicial: readonly OportunidadDelLead[]
  embudos: readonly Embudo[]
  // El embudo que esta persona dejó a la vista la última vez (`leads.embudo_de_la_ficha`), o nada.
  embudoRecordado: string | null
  // Dónde ya tiene una abierta (de la primera lectura del servidor; lo cargado manda: `abiertasDeLoCargado`): al crear, esos embudos van apagados.
  abiertasPorEmbudo: readonly AbiertaEnEmbudo[]
  // Cartera y `leads.editar` (lo dice la base).
  puedoCrear: boolean
  // Tiene más de las que trajo el servidor: están en «Ver en el embudo».
  hayMas: boolean
}

type PropsDelPanel = {
  puedoCrear: boolean
  panel: ReturnType<typeof usePanelDeOportunidad>
  editando: OportunidadDelLead | null
  embudos: readonly Embudo[]
  embudo: Embudo | null
  abiertas: readonly AbiertaEnEmbudo[]
  leadId: string
  alGuardar: (oportunidad: Oportunidad) => void
  elegir: (embudoId: string) => void
}

// «Nueva oportunidad» o «Editar» en su panel con URL (empieza en el embudo que se ve).
function PanelDelBloque({ puedoCrear, panel, editando, embudo, elegir, ...resto }: PropsDelPanel) {
  if (!puedoCrear || !(panel.nueva || editando)) {
    return null
  }
  return (
    <PanelDeOportunidad
      key={editando?.actualizadoEn ?? 'nueva'}
      leadId={resto.leadId}
      oportunidad={editando}
      embudos={resto.embudos}
      embudoPreferido={embudo?.id ?? null}
      abiertas={resto.abiertas}
      alGuardar={(creada) => {
        resto.alGuardar(creada)
        // Una nueva en otro embudo que el que se ve: se pasa a ése, para que la persona la vea entrar.
        if (!editando && embudo && creada.embudoId !== embudo.id) {
          elegir(creada.embudoId)
        }
      }}
      alCerrar={panel.cerrar}
    />
  )
}

// El bloque «Oportunidades» de la ficha: el embudo de este lead. Una columna por etapa del embudo elegido (el selector sólo si quien mira tiene más
// de uno; recuerda el último), con las oportunidades de este lead en cada etapa, que se mueven arrastrando o con «Mover a» del «⋯» de cada una.
// «Nueva» en el título y, a su lado, el «⋯» del bloque con «Ver en el embudo» (la vista filtrada por este lead). Sus paneles viven en la URL de la ficha.
export function OportunidadesDelLead(props: Props) {
  const { leadId, embudos, puedoCrear } = props
  const panel = usePanelDeOportunidad()
  const movida = usePanelDeMovida()
  const bloque = useBloqueDeOportunidades(props)
  const { oportunidades, embudo, elegir } = bloque
  const { lista, hayMas, moverA, alGuardar } = oportunidades
  const editando = panel.editando ? (lista.find((o) => o.id === panel.editando) ?? null) : null
  return (
    <CuerpoDelBloque
      leadId={leadId}
      embudos={embudos}
      puedoCrear={puedoCrear}
      bloque={bloque}
      salidas={{
        alNueva: panel.abrirNueva,
        alEditar: panel.abrirEdicion,
        alPedirMotivo: movida.pedir,
      }}
    >
      <PanelDelBloque
        puedoCrear={puedoCrear}
        panel={panel}
        editando={editando}
        embudos={embudos}
        embudo={embudo}
        abiertas={abiertasDeLoCargado(props.abiertasPorEmbudo, lista, hayMas, embudos)}
        leadId={leadId}
        alGuardar={alGuardar}
        elegir={elegir}
      />
      <MovidaDeLaFicha
        activa={puedoCrear}
        panel={movida}
        lista={lista}
        embudos={embudos}
        moverA={moverA}
      />
      <RefrescarAlVolver activo={!hayPanelAbierto(panel.nueva, editando, movida.abierto)} />
    </CuerpoDelBloque>
  )
}

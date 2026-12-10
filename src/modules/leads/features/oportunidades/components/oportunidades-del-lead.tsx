'use client'

import { FalloDeLaBusqueda } from '@/shared/ui/ficha-en-bloques/fallo-de-la-busqueda'
import { LupaDelBloque } from '@/shared/ui/ficha-en-bloques/lupa-del-bloque'
import { SinCoincidencias } from '@/shared/ui/ficha-en-bloques/sin-coincidencias'
import {
  useBusquedaDelBloque,
  type BusquedaDelBloque,
} from '@/shared/ui/ficha-en-bloques/use-busqueda-del-bloque'
import { CLAVE_DE_BUSQUEDA_DE_OPORTUNIDADES } from '../../../entities/bloques-de-la-ficha'
import type { Embudo } from '../../../entities/embudo'
import type { Oportunidad, OportunidadDelLead } from '../../../entities/oportunidad'
import { abiertasDeLoCargado, type AbiertaEnEmbudo } from '../../../entities/oportunidad-unica'
import { RefrescarAlVolver } from '../../ficha/components/refrescar-al-volver'
import { useBloqueDeOportunidades } from '../hooks/use-bloque-de-oportunidades'
import {
  useBusquedaDeOportunidades,
  type VistaDeLaBusqueda,
} from '../hooks/use-busqueda-de-oportunidades'
import { usePanelDeMovida } from '../hooks/use-panel-de-movida'
import { usePanelDeOportunidad } from '../hooks/use-panel-de-oportunidad'
import { CuerpoDelBloque } from './cuerpo-del-bloque'
import { EsqueletoDelTablero } from './esqueleto-de-oportunidades'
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

// Lo que va en lugar del selector y el tablero mientras se busca, si algo.
function enLugarDelTablero(
  vista: VistaDeLaBusqueda,
  busqueda: BusquedaDelBloque,
  reintentar: () => void,
) {
  if (busqueda.termino === null || vista === 'tablero') {
    return null
  }
  if (vista === 'esqueleto') {
    return <EsqueletoDelTablero />
  }
  if (vista === 'fallo') {
    return <FalloDeLaBusqueda alReintentar={reintentar} />
  }
  return <SinCoincidencias termino={busqueda.termino} alLimpiar={busqueda.limpiar} />
}

// El bloque «Oportunidades» de la ficha: el embudo de este lead. Una columna por etapa del embudo elegido (el selector sólo si quien mira tiene más
// de uno; recuerda el último), con las oportunidades de este lead en cada etapa, que se mueven arrastrando o con «Mover a» del «⋯» de cada una.
// «+ Nueva» en la cabecera y, a su lado, el «⋯» del bloque con «Ver en el embudo» (la vista filtrada por este lead). Sus paneles viven en la URL de la ficha.
// La lupa del título (`?buscar_oportunidades=`) busca por título, embudo o etapa: con un término, el bloque es el de lo encontrado
// (`useBusquedaDeOportunidades`), con los mismos paneles; dónde ya hay una abierta, al crear, sigue saliendo de lo de siempre.
export function OportunidadesDelLead(props: Props) {
  const { leadId, embudos, puedoCrear } = props
  const panel = usePanelDeOportunidad()
  const movida = usePanelDeMovida()
  const normal = useBloqueDeOportunidades(props)
  const busqueda = useBusquedaDelBloque(CLAVE_DE_BUSQUEDA_DE_OPORTUNIDADES)
  const { termino } = busqueda
  const buscada = useBusquedaDeOportunidades({
    leadId,
    termino,
    inicial: props.inicial,
    embudos,
    normal,
  })
  const bloque = termino === null ? normal : buscada.bloque
  const { oportunidades, embudo, elegir } = bloque
  const { lista, moverA, alGuardar } = oportunidades
  const editando = panel.editando ? (lista.find((o) => o.id === panel.editando) ?? null) : null
  return (
    <CuerpoDelBloque
      leadId={leadId}
      embudos={embudos}
      puedoCrear={puedoCrear}
      bloque={bloque}
      deSiempre={{
        hayMas: normal.oportunidades.hayMas,
        // De lo que está en las dos manda lo encontrado: se pudo mover mientras se buscaba.
        lista: normal.oportunidades.lista.map((o) => lista.find((x) => x.id === o.id) ?? o),
      }}
      busqueda={{
        lupa: (
          <LupaDelBloque
            bloque="Oportunidades"
            marcador="Embudo, etapa u oportunidad"
            busqueda={busqueda}
          />
        ),
        termino,
        leyendo: buscada.leyendo,
        enLugar: enLugarDelTablero(buscada.vista, busqueda, buscada.reintentar),
      }}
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
        abiertas={abiertasDeLoCargado(
          props.abiertasPorEmbudo,
          normal.oportunidades.lista,
          normal.oportunidades.hayMas,
          embudos,
        )}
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

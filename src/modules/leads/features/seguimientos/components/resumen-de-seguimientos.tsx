'use client'

import { useState } from 'react'
import { FILA_CON_LUPA, TITULO_DE_BLOQUE } from '@/shared/ui/ficha-en-bloques'
import { LupaDelBloque } from '@/shared/ui/ficha-en-bloques/lupa-del-bloque'
import {
  useBusquedaDelBloque,
  type BusquedaDelBloque,
} from '@/shared/ui/ficha-en-bloques/use-busqueda-del-bloque'
import { MasAcciones } from '@/shared/ui/lista'
import { useRegional } from '@/shared/ui/regional'
import type { TipoDeSeguimiento } from '../../../entities/alta'
import { CLAVE_DE_BUSQUEDA_DE_SEGUIMIENTOS } from '../../../entities/bloques-de-la-ficha'
import type { PaginaDeRecordatorios } from '../../../entities/pagina-de-recordatorios'
import type { Recordatorio } from '../../../entities/recordatorios'
import type { PaginaDeSeguimientos } from '../../../entities/seguimiento'
import { RecordatoriosDelLead } from '../../recordatorios/components/recordatorios-del-lead'
import { useBusquedaDeSeguimientos } from '../hooks/use-busqueda-de-seguimientos'
import { useSeguimientos, type Seguimientos } from '../hooks/use-seguimientos'
import { useTodosDeLaFicha, type TodosAbiertos } from '../hooks/use-todos-de-la-ficha'
import { DrawerDeTodos } from './drawer-de-todos'
import { EnLugarDeLaLinea } from './en-lugar-de-la-linea'
import { LineaDeSeguimientos } from './linea-de-seguimientos'
import { MasDelSeguimiento } from './mas-del-seguimiento'

type Props = {
  leadId: string
  leadNombre: string
  seguimientos: PaginaDeSeguimientos
  recordatorios: PaginaDeRecordatorios
  tipos: readonly TipoDeSeguimiento[]
}

// La fila del título: el `h2` crece y se parte en líneas; a su derecha, de 44 px en el celular, la lupa, el «+» (anotar o agendar) y el «⋯»
// con «Ver tus recordatorios» (siempre: los recordatorios son de quien mira). No baja de renglón: tres iconos caben al 200 % en la columna.
// La lupa abierta tapa el título con su campo (`FILA_CON_LUPA`) y deja a la vista el «+» y el «⋯».
function TituloDelSeguimiento({
  todos,
  busqueda,
  puedoAnotar,
  puedoAgendar,
  hayTipos,
}: {
  todos: TodosAbiertos
  busqueda: BusquedaDelBloque
  puedoAnotar: boolean
  puedoAgendar: boolean
  hayTipos: boolean
}) {
  return (
    <div className="flex min-w-0 items-center gap-1">
      <div className={`${FILA_CON_LUPA} grow`}>
        <h2
          id="seguimientos-titulo"
          tabIndex={-1}
          className={`${TITULO_DE_BLOQUE} min-w-0 grow break-words`}
        >
          Seguimiento
        </h2>
        <LupaDelBloque bloque="Seguimiento" marcador="Título, nota o tipo" busqueda={busqueda} />
      </div>
      <MasDelSeguimiento
        puedoAnotar={puedoAnotar}
        puedoAgendar={puedoAgendar}
        hayTipos={hayTipos}
      />
      <MasAcciones
        nombre="«Seguimiento»"
        acciones={[
          {
            tipo: 'accion',
            clave: 'ver-recordatorios',
            etiqueta: 'Ver tus recordatorios',
            despuesDeCerrar: true,
            alElegir: () => {
              todos.abrir('recordatorios')
            },
          },
        ]}
      />
    </div>
  )
}

// Lo encontrado, con lo que vuelve de una RPC puesto también en la línea de siempre (si cae en su ventana): al cerrar la búsqueda no
// vuelve una versión vieja.
function enLasDos(encontrados: Seguimientos, normal: Seguimientos): Seguimientos {
  return {
    ...encontrados,
    poner: (uno) => {
      encontrados.poner(uno)
      normal.poner(uno)
    },
  }
}

// El bloque «Seguimiento» de la ficha, en una columna: el título con su lupa, su «+» y su «⋯», tu recordatorio más próximo (con
// «Completar»; sin pendientes no se dibuja) y los últimos seguimientos en línea de tiempo con «Ver todos». «Ver todos» y «Ver tus
// recordatorios» abren la lista completa en un drawer (`?todos=`); con él abierto, los modales de la URL son suyos: los de acá no responden
// (nunca dos modales a la vez). Lo que manda el servidor de nuevo (tras volver a leer la ficha) se siembra sin volver a montar nada: el foco
// no se pierde. Con un término en la lupa (`?buscar_seguimientos=`), los mismos componentes dibujan lo encontrado en la base (lo anterior,
// atenuado, mientras lee): los modales nunca se desmontan.
export function ResumenDeSeguimientos({
  leadId,
  leadNombre,
  seguimientos: inicial,
  recordatorios,
  tipos,
}: Props) {
  const { zonaHoraria } = useRegional()
  const normal = useSeguimientos(leadId, inicial)
  const busqueda = useBusquedaDelBloque(CLAVE_DE_BUSQUEDA_DE_SEGUIMIENTOS)
  const { termino } = busqueda
  const buscada = useBusquedaDeSeguimientos({
    leadId,
    termino,
    seguimientos: inicial,
    recordatorios,
  })
  const todos = useTodosDeLaFicha()
  const atiendeLaUrl = todos.abierto === null
  // El próximo contacto que nace con un seguimiento: puede ser el más próximo.
  const [agendados, setAgendados] = useState<Recordatorio[]>([])
  const seguimientos = termino === null ? normal : enLasDos(buscada.seguimientos, normal)
  const leyendo = termino !== null && buscada.estado === 'leyendo'
  return (
    <section aria-labelledby="seguimientos-titulo" className="grid min-w-0 gap-3">
      <TituloDelSeguimiento
        todos={todos}
        busqueda={busqueda}
        puedoAnotar={normal.puedoAnotar}
        puedoAgendar={recordatorios.puedoAgendar}
        hayTipos={tipos.length > 0}
      />
      <div
        aria-busy={leyendo}
        data-busqueda-del-bloque={termino ?? undefined}
        className={`grid min-w-0 gap-3 ${leyendo ? 'opacity-60' : ''}`}
      >
        <RecordatoriosDelLead
          leadId={leadId}
          zona={zonaHoraria}
          inicial={termino === null ? recordatorios : buscada.recordatorios}
          agendados={agendados}
          forma="resumen"
          atiendeLaUrl={atiendeLaUrl}
        />
        <LineaDeSeguimientos
          leadId={leadId}
          tipos={tipos}
          zona={zonaHoraria}
          seguimientos={seguimientos}
          forma="resumen"
          atiendeLaUrl={atiendeLaUrl}
          enLugar={
            termino === null || buscada.vista === 'lista' ? undefined : (
              <EnLugarDeLaLinea
                vista={buscada.vista}
                termino={termino}
                alLimpiar={busqueda.limpiar}
                alReintentar={buscada.reintentar}
              />
            )
          }
          alVerTodos={() => {
            todos.abrir('seguimientos', termino)
          }}
          alAgendar={(recordatorio) => {
            setAgendados((antes) => [...antes, recordatorio])
          }}
        />
      </div>
      <DrawerDeTodos leadId={leadId} leadNombre={leadNombre} todos={todos} />
    </section>
  )
}

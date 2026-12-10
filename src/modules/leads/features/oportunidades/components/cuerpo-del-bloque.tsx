'use client'

import { PlusIcon, TargetIcon } from 'lucide-react'
import type { Route } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { conteoDeLaPastilla, type ConteoAcotado } from '@/shared/lib/conteo'
import { Button } from '@/shared/ui/button'
import { CabeceraDeBloque, VacioDeBloque } from '@/shared/ui/ficha-en-bloques'
import type { Embudo, EtapaGuardada } from '../../../entities/embudo'
import { rutaDelEmbudoDelLead } from '../../../entities/embudo-del-lead'
import type { OportunidadDelLead } from '../../../entities/oportunidad'
import {
  etapaActualDe,
  vacioDelTablero,
  type TableroDelLead,
} from '../../../entities/tablero-del-lead'
import { SelectorDeEmbudo } from '../../embudo/components/selector-de-embudo'
import type { BloqueDeOportunidades } from '../hooks/use-bloque-de-oportunidades'
import { TableroDelLeadDiferido } from './diferidos'
import { MenuDelBloque } from './menu-del-bloque'

// «+ Nueva», el botón principal del bloque. En la cabecera se nombra «Nueva oportunidad»; en el vacío, por lo que dice.
function BotonNueva({ alAbrir, nombre }: { alAbrir: () => void; nombre?: string }) {
  return (
    <Button
      type="button"
      size="sm"
      className="min-h-11 md:min-h-8"
      aria-label={nombre}
      onClick={alAbrir}
    >
      <PlusIcon aria-hidden />
      Nueva
    </Button>
  )
}

// «Ver en el embudo» al pie, sólo cuando algo no se dibuja: un enlace de texto, sin número, a la vista filtrada por el lead.
function VerEnElEmbudo({ href }: { href: string }) {
  return (
    <Link
      href={href as Route}
      className="inline-flex min-h-11 w-fit items-center text-(length:--text-sm) font-medium text-(--color-primario) underline-offset-2 hover:underline md:min-h-8"
    >
      Ver en el embudo
    </Link>
  )
}

type Oportunidades = BloqueDeOportunidades['oportunidades']

// La cabecera (con la lupa, si quien la usa la pasa): el contador, «+ Nueva» (si puede crear) y el «⋯» del bloque.
function TituloDelBloque(props: {
  puedoCrear: boolean
  alNueva: () => void
  verEnElEmbudo: string
  lupa: ReactNode
  conteo: ConteoAcotado
}) {
  return (
    <CabeceraDeBloque
      id="titulo-oportunidades"
      titulo="Oportunidades"
      conteo={props.conteo}
      lupa={props.lupa}
      accion={
        props.puedoCrear ? <BotonNueva alAbrir={props.alNueva} nombre="Nueva oportunidad" /> : null
      }
      resto={<MenuDelBloque verEnElEmbudo={props.verEnElEmbudo} />}
    />
  )
}

type PropsDelTablero = {
  tablero: TableroDelLead<OportunidadDelLead> | null
  puedoCrear: boolean
  oportunidades: Oportunidades
  alPedirMotivo: (o: OportunidadDelLead, etapa: EtapaGuardada) => void
  alEditar: (id: string) => void
  alNueva: () => void
  // El término de la búsqueda, ya leído: el tablero se corre hasta lo encontrado.
  termino: string | null
}

// El tablero, o el vacío (sin embudo, o sin oportunidades de este lead en el elegido), y «Ver en el embudo» si algo no se dibuja.
function CuerpoDelTablero({
  tablero,
  puedoCrear,
  oportunidades,
  alPedirMotivo,
  alEditar,
  alNueva,
  termino,
}: PropsDelTablero) {
  if (tablero === null || tablero.vacio) {
    return (
      <VacioDeBloque Icono={TargetIcon} texto={vacioDelTablero(tablero?.embudo.nombre ?? null)}>
        {puedoCrear ? <BotonNueva alAbrir={alNueva} /> : null}
      </VacioDeBloque>
    )
  }
  return (
    <>
      <div className="min-h-24 min-w-0">
        <TableroDelLeadDiferido
          tablero={tablero}
          puedeEditar={puedoCrear}
          ocupada={oportunidades.ocupada}
          alMover={oportunidades.moverA}
          alPedirMotivo={alPedirMotivo}
          alEditar={(o) => {
            alEditar(o.id)
          }}
          alEliminar={(o) => void oportunidades.quitar(o)}
          termino={termino}
        />
      </div>
      {tablero.hayMasFuera ? <VerEnElEmbudo href={tablero.verEnElEmbudo} /> : null}
    </>
  )
}

// Lo que hacen «Nueva», «Editar» y soltar en una perdida: en la ficha abren su panel; en el modal de la lista llevan a la ficha (ningún modal abre otro).
export type SalidasDelBloque = {
  alNueva: () => void
  alEditar: (id: string) => void
  alPedirMotivo: (o: OportunidadDelLead, etapa: EtapaGuardada) => void
}

// Arriba del tablero: el embudo (el selector si quien mira tiene más de uno, su nombre si no) y la etapa en la que está este lead.
function EmbudoYEtapa({
  embudos,
  bloque,
  lista,
}: Pick<Props, 'embudos' | 'bloque'> & { lista: readonly OportunidadDelLead[] }) {
  const { embudo } = bloque
  const etapa = embudo ? etapaActualDe(lista, embudo) : null
  if (!embudo || (embudos.length < 2 && etapa === null)) {
    return null
  }
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-(length:--text-sm)">
      {embudos.length > 1 ? (
        <SelectorDeEmbudo
          embudos={embudos}
          actual={embudo.id}
          alElegir={bloque.elegir}
          cerrarAlElegir
        />
      ) : (
        <p className="min-w-0 font-semibold break-words text-(--color-ink)">{embudo.nombre}</p>
      )}
      {etapa ? (
        <p data-etapa-actual className="min-w-0 break-words text-(--color-ink-soft)">
          Etapa actual: <strong className="font-semibold text-(--color-ink)">{etapa.nombre}</strong>
        </p>
      ) : null}
    </div>
  )
}

// El embudo con la etapa y el tablero del elegido.
function SelectorYTablero({
  embudos,
  puedoCrear,
  bloque,
  salidas,
  termino,
  lista,
}: Pick<Props, 'embudos' | 'puedoCrear' | 'bloque' | 'salidas'> & {
  termino: string | null
  lista: readonly OportunidadDelLead[]
}) {
  return (
    <>
      <EmbudoYEtapa embudos={embudos} bloque={bloque} lista={lista} />
      <CuerpoDelTablero
        tablero={bloque.tablero}
        puedoCrear={puedoCrear}
        oportunidades={bloque.oportunidades}
        alPedirMotivo={salidas.alPedirMotivo}
        alEditar={salidas.alEditar}
        alNueva={salidas.alNueva}
        termino={termino}
      />
    </>
  )
}

// La búsqueda del bloque, sólo en la ficha (el modal de `/leads` no la pasa): el término, si lo anterior está atenuado mientras llega lo
// nuevo, y lo que va en lugar del selector y el tablero (esqueleto, fallo o vacío por búsqueda), si algo.
export type BusquedaEnElCuerpo = {
  lupa: ReactNode
  termino: string | null
  leyendo: boolean
  enLugar: ReactNode
}

// El término con lo suyo ya leído (el tablero se corre hasta lo encontrado); nulo sin búsqueda o mientras se lee.
const terminoLeido = (busqueda: BusquedaEnElCuerpo | undefined): string | null =>
  busqueda && !busqueda.leyendo ? busqueda.termino : null

type Props = {
  leadId: string
  embudos: readonly Embudo[]
  puedoCrear: boolean
  bloque: BloqueDeOportunidades
  salidas: SalidasDelBloque
  busqueda?: BusquedaEnElCuerpo
  // Todo lo cargado, sin búsqueda (sin esto, lo del `bloque`): de ahí salen la pastilla y la etapa actual.
  deSiempre?: Pick<Oportunidades, 'lista' | 'hayMas'>
  // Lo que monta quien lo usa (los paneles de la ficha), dentro de la sección.
  children?: ReactNode
}

// Lo que va bajo la cabecera: el embudo y el tablero; al buscar, atenuado mientras llega otro o, en su lugar, su estado.
function Contenido({
  busqueda,
  ...resto
}: Pick<Props, 'embudos' | 'puedoCrear' | 'bloque' | 'salidas' | 'busqueda'> & {
  lista: readonly OportunidadDelLead[]
}) {
  const leyendo = busqueda?.leyendo ?? false
  return (
    <div
      aria-busy={leyendo}
      data-busqueda-del-bloque={busqueda?.termino ?? undefined}
      className={`grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 ${leyendo ? 'opacity-60' : ''}`}
    >
      {busqueda?.enLugar ?? <SelectorYTablero {...resto} termino={terminoLeido(busqueda)} />}
    </div>
  )
}

// El bloque «Oportunidades»: la cabecera con su contador, «+ Nueva» y su «⋯» (y la lupa, en la ficha), el embudo con la etapa actual
// y el tablero del embudo elegido. Con un término, lo mismo con lo encontrado (atenuado mientras llega otro) o, en su lugar, su estado.
export function CuerpoDelBloque({
  leadId,
  embudos,
  puedoCrear,
  bloque,
  salidas,
  busqueda,
  deSiempre = bloque.oportunidades,
  children,
}: Props) {
  const { tablero } = bloque
  return (
    <section
      aria-labelledby="titulo-oportunidades"
      className="@container/oportunidades grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2"
    >
      <TituloDelBloque
        puedoCrear={puedoCrear}
        alNueva={salidas.alNueva}
        verEnElEmbudo={tablero?.verEnElEmbudo ?? rutaDelEmbudoDelLead(null, leadId)}
        lupa={busqueda?.lupa}
        conteo={conteoDeLaPastilla(deSiempre.lista.length, deSiempre.hayMas)}
      />
      <Contenido
        embudos={embudos}
        puedoCrear={puedoCrear}
        bloque={bloque}
        salidas={salidas}
        busqueda={busqueda}
        lista={deSiempre.lista}
      />
      {children}
    </section>
  )
}

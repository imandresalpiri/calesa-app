'use client'

import type { Route } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { TituloDeBloqueConAccion } from '@/shared/ui/ficha-en-bloques'
import type { Embudo, EtapaGuardada } from '../../../entities/embudo'
import { rutaDelEmbudoDelLead } from '../../../entities/embudo-del-lead'
import type { OportunidadDelLead } from '../../../entities/oportunidad'
import { vacioDelTablero, type TableroDelLead } from '../../../entities/tablero-del-lead'
import { SelectorDeEmbudo } from '../../embudo/components/selector-de-embudo'
import type { BloqueDeOportunidades } from '../hooks/use-bloque-de-oportunidades'
import { TableroDelLeadDiferido } from './diferidos'
import { MenuDelBloque } from './menu-del-bloque'

// «Nueva» (su nombre accesible: «Nueva oportunidad»): la única acción del título.
function BotonNueva({ alAbrir }: { alAbrir: () => void }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="min-h-11 md:min-h-8"
      aria-label="Nueva oportunidad"
      onClick={alAbrir}
    >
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

// El título (con la lupa, si quien lo usa la pasa): «Nueva» (si puede crear) y, a su lado, el «⋯» del bloque.
function TituloDelBloque(props: {
  puedoCrear: boolean
  alNueva: () => void
  verEnElEmbudo: string
  lupa: ReactNode
}) {
  return (
    <TituloDeBloqueConAccion
      id="titulo-oportunidades"
      titulo="Oportunidades"
      lupa={props.lupa}
      accion={
        <div className="flex min-w-0 gap-1 [&>*:first-child]:grow">
          {props.puedoCrear ? <BotonNueva alAbrir={props.alNueva} /> : null}
          <MenuDelBloque verEnElEmbudo={props.verEnElEmbudo} />
        </div>
      }
    />
  )
}

type PropsDelTablero = {
  tablero: TableroDelLead<OportunidadDelLead> | null
  puedoCrear: boolean
  oportunidades: Oportunidades
  alPedirMotivo: (o: OportunidadDelLead, etapa: EtapaGuardada) => void
  alEditar: (id: string) => void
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
  termino,
}: PropsDelTablero) {
  if (tablero === null || tablero.vacio) {
    return (
      <p className="text-(length:--text-sm) text-(--color-ink-faint)">
        {vacioDelTablero(tablero?.embudo.nombre ?? null)}
      </p>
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

// El selector de embudo (si quien mira tiene más de uno) y el tablero del elegido.
function SelectorYTablero({
  embudos,
  puedoCrear,
  bloque,
  salidas,
  termino,
}: Pick<Props, 'embudos' | 'puedoCrear' | 'bloque' | 'salidas'> & { termino: string | null }) {
  const { embudo } = bloque
  return (
    <>
      {embudo && embudos.length > 1 ? (
        <div>
          <SelectorDeEmbudo
            embudos={embudos}
            actual={embudo.id}
            alElegir={bloque.elegir}
            cerrarAlElegir
          />
        </div>
      ) : null}
      <CuerpoDelTablero
        tablero={bloque.tablero}
        puedoCrear={puedoCrear}
        oportunidades={bloque.oportunidades}
        alPedirMotivo={salidas.alPedirMotivo}
        alEditar={salidas.alEditar}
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
  // Lo que monta quien lo usa (los paneles de la ficha), dentro de la sección.
  children?: ReactNode
}

// El bloque «Oportunidades»: el título con «Nueva» y su «⋯» (y la lupa, en la ficha), el selector de embudo (si quien mira tiene más de uno)
// y el tablero del embudo elegido. Con un término, lo mismo con lo encontrado (atenuado mientras llega otro) o, en su lugar, su estado.
export function CuerpoDelBloque({
  leadId,
  embudos,
  puedoCrear,
  bloque,
  salidas,
  busqueda,
  children,
}: Props) {
  const { tablero } = bloque
  const leyendo = busqueda?.leyendo ?? false
  const enLugar = busqueda?.enLugar ?? null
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
      />
      <div
        aria-busy={leyendo}
        data-busqueda-del-bloque={busqueda?.termino ?? undefined}
        className={`grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 ${leyendo ? 'opacity-60' : ''}`}
      >
        {enLugar ?? (
          <SelectorYTablero
            embudos={embudos}
            puedoCrear={puedoCrear}
            bloque={bloque}
            salidas={salidas}
            termino={terminoLeido(busqueda)}
          />
        )}
      </div>
      {children}
    </section>
  )
}

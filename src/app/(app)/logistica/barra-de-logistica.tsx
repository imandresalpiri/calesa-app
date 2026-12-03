import type { Route } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { SettingsIcon } from 'lucide-react'
import { getLive } from '@/modules/equipo'
import { CLAVE_DE_ORIGEN_DE_LOGISTICA, type OrigenDeLaCadena } from '@/modules/logistica'
import { FilaConDesborde } from '@/modules/logistica/pantallas/barra'
import type { Permisos } from '@/shared/lib/permisos'
import { rutaDeParteDelOrigen, unParametro } from '@/shared/lib/rutas'
import { PestanasDeOrigen } from '@/shared/ui/pestanas-de-origen'
import {
  destinoDeConfigurar,
  hrefDeOtroOrigen,
  pestanasDelOrigen,
  pestanasQuePidenElFlujo,
  type PestanaDeLogistica,
} from './enlaces'
import { origenDeLaPagina, type OrigenDeLaPagina } from './origen-de-la-pagina'
import { RecordarElOrigen } from './recordar-el-origen'

type Parametros = Promise<Record<string, string | string[] | undefined>>

// La barra de arriba de toda página de Logística, en dos filas de alto fijo (el mismo de `EsqueletoDeLaBarra`): los orígenes, como en Vehículos, y las pestañas del
// origen elegido (Cadena · Bandeja del día · y Embarques, Aduana, Gastos si su flujo las usa y la persona las ve), con el ⚙ «Configurar» a la derecha. La dibuja
// cada página, no el layout: un layout no recibe `?origen=` ni se vuelve a dibujar entre páginas hermanas, y la unidad marca el origen de su vehículo. Enlaces de
// servidor: lo único del cliente es el desborde de la primera fila y guardar el último origen. Con el Modo Live (sólo se ve la Cadena), sólo los orígenes.
export async function BarraDeLogistica({
  searchParams,
  pestana,
}: {
  searchParams: Parametros
  pestana: PestanaDeLogistica
}) {
  await connection()
  const pedido = unParametro((await searchParams)[CLAVE_DE_ORIGEN_DE_LOGISTICA])
  const [datos, live] = await Promise.all([origenDeLaPagina(pedido), getLive()])
  const origen = datos.resuelto.tipo === 'ok' ? datos.resuelto.origen : null
  return (
    <Barra
      datos={datos}
      pestana={pestana}
      marcado={origen?.id ?? null}
      recordar={datos.resuelto.tipo === 'ok' && datos.resuelto.recordar}
      soloOrigenes={live.encendido}
    />
  )
}

// La barra en la página de una unidad o de un embarque: marca el origen del vehículo (o del embarque) y sus pestañas son las de ese origen, con `pestana` marcada (la de un embarque es
// Embarques; la de una unidad, ninguna). Entrar a uno no es elegir un origen: no se recuerda. Si la persona no tiene ese origen entre los suyos (la base igual le deja verlo), ninguno
// queda marcado y las pestañas son las del que se abriría sin `?origen=`; también si no se pudo abrir (`origenId` nulo).
export async function BarraDeLaUnidad({
  origenId,
  pestana = null,
}: {
  origenId: string | null
  pestana?: PestanaDeLogistica | null
}) {
  const delVehiculo = origenId === null ? null : await origenDeLaPagina(origenId)
  if (delVehiculo !== null && delVehiculo.resuelto.tipo === 'ok') {
    return <Barra datos={delVehiculo} pestana={pestana} marcado={origenId} recordar={false} />
  }
  return (
    <Barra
      datos={await origenDeLaPagina(undefined)}
      pestana={pestana}
      marcado={null}
      recordar={false}
    />
  )
}

function Barra({
  datos,
  pestana,
  marcado,
  recordar,
  soloOrigenes = false,
}: {
  datos: OrigenDeLaPagina
  pestana: PestanaDeLogistica | null
  marcado: string | null
  recordar: boolean
  // El Modo Live: la segunda fila queda, con su alto, sin pestañas ni ⚙.
  soloOrigenes?: boolean
}) {
  const { permisos, resuelto, paraConfigurar } = datos
  if (
    resuelto.tipo !== 'ok' &&
    resuelto.tipo !== 'sin_permiso' &&
    resuelto.tipo !== 'no_disponible'
  ) {
    return null
  }
  const deLasPestanas = resuelto.tipo === 'ok' ? resuelto.origen : null
  return (
    <div data-barra-de-logistica className="grid gap-1">
      <PestanasDeOrigen
        pestanas={resuelto.origenes.map((o) => ({
          id: o.id,
          nombre: o.nombre,
          color: o.color,
          href: hrefDeOtroOrigen(pestana, o, permisos),
        }))}
        actual={marcado}
      />
      {soloOrigenes ? (
        <div aria-hidden className="h-11 md:h-8" />
      ) : (
        <FilaDelOrigen
          origen={deLasPestanas}
          pestana={pestana}
          permisos={permisos}
          configurar={destinoDeConfigurar(deLasPestanas?.id ?? null, paraConfigurar)}
        />
      )}
      {recordar && deLasPestanas !== null ? <RecordarElOrigen origenId={deLasPestanas.id} /> : null}
    </div>
  )
}

// La segunda fila, de alto fijo: las pestañas del origen (si se abrió uno) y el ⚙ «Configurar» (si quien mira configura alguno).
function FilaDelOrigen({
  origen,
  pestana,
  permisos,
  configurar,
}: {
  origen: OrigenDeLaCadena | null
  pestana: PestanaDeLogistica | null
  permisos: Permisos
  configurar: string | null
}) {
  return (
    <div className="flex h-11 min-w-0 items-center gap-2 md:h-8">
      {origen !== null ? (
        <PestanasDelOrigen origen={origen} pestana={pestana} permisos={permisos} />
      ) : (
        <span className="flex-1" />
      )}
      {configurar !== null ? (
        <Link
          href={rutaDeParteDelOrigen(configurar, 'fases')}
          aria-label="Configurar la logística"
          className="inline-flex h-full min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-(--radius-pill) px-3 text-(length:--text-sm) text-(--color-ink-soft) hover:text-(--color-ink)"
        >
          <SettingsIcon aria-hidden className="size-4" />
          <span className="max-sm:sr-only">Configurar</span>
        </Link>
      ) : null}
    </div>
  )
}

// Las pestañas del origen. Si su flujo no se pudo leer, sólo Cadena y Bandeja del día, y una línea lo dice en la misma fila (no cambia el alto).
function PestanasDelOrigen({
  origen,
  pestana,
  permisos,
}: {
  origen: OrigenDeLaCadena
  pestana: PestanaDeLogistica | null
  permisos: Permisos
}) {
  return (
    <FilaConDesborde nombre={`Logística de ${origen.nombre}`}>
      {pestanasDelOrigen(permisos, origen).map((p) => (
        <Link
          key={p.clave}
          href={p.href as Route}
          aria-current={p.clave === pestana ? 'page' : undefined}
          className="inline-flex h-full shrink-0 items-center rounded-(--radius-pill) px-3 text-(length:--text-sm) whitespace-nowrap text-(--color-ink-soft) hover:text-(--color-ink) aria-[current=page]:bg-(--color-surface) aria-[current=page]:font-medium aria-[current=page]:text-(--color-ink)"
        >
          {p.titulo}
        </Link>
      ))}
      {origen.reglas === null ? (
        <p
          role="status"
          className="flex shrink-0 items-center gap-2 px-2 text-(length:--text-sm) whitespace-nowrap text-(--color-ink-soft)"
        >
          No pudimos leer el flujo de {origen.nombre}: faltan {enumerar(pestanasQuePidenElFlujo())}.
          <Link
            href={hrefDeOtroOrigen(pestana, origen, permisos) as Route}
            className="font-medium text-(--color-ink) underline underline-offset-2"
          >
            Reintentar
          </Link>
        </p>
      ) : null}
    </FilaConDesborde>
  )
}

// «Embarques, Aduana y Gastos».
function enumerar(titulos: readonly string[]): string {
  if (titulos.length <= 1) return titulos.join('')
  return `${titulos.slice(0, -1).join(', ')} y ${titulos.at(-1) ?? ''}`
}

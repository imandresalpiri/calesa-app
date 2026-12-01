'use client'

import type { ReactNode } from 'react'
import { cn } from 'cn'
import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import type { DestinoDeLaAyuda } from '../../../entities/destino-de-la-ayuda'
import {
  celdaDeTabla,
  type CeldaDeTabla,
  type ColumnaDeTabla,
  type FilaDeTabla,
} from '../../../entities/tabla-de-ayuda'

// Si las cifras van como dinero (P13): pasan por `<Monto>` con la moneda de la celda y el Modo Live las tapa. Nulo, a la vista.
export type DineroDeLaAyuda = { moneda: string | undefined } | null

// Dónde se tocó una cifra: la fila (su posición) y la columna de la tabla.
export type LugarDeLaCifra = { fila: number; columna: string }

// Cómo se elige un valor: el destino de cada columna, qué hace el clic y el nombre del botón (con el Modo Live ya resuelto). `motivo`: por qué las cifras que no llenan nada
// no se tocan (el candado de la celda de la ayuda), para su `title`.
export type Eleccion = {
  llenaPor: ReadonlyMap<string, DestinoDeLaAyuda>
  alElegir: (destino: DestinoDeLaAyuda, valor: number, donde: LugarDeLaCifra) => void
  nombre: (destino: DestinoDeLaAyuda, valor: number) => string
  motivo: string | null
}

// Lo que el hueco de la edición (área `tablas`) pone en una fila: sus acciones (✎ y 🗑, o «Volver») en la última columna, si está tachada (quitada hasta guardar) y,
// abierta, el campo de cada columna en lugar de su valor.
export type FilaEditadaDeLaAyuda = {
  acciones: ReactNode
  quitada: boolean
  campo: ((columna: ColumnaDeTabla) => ReactNode) | null
}

function ContenidoDeLaCelda({ celda, dinero }: { celda: CeldaDeTabla; dinero: DineroDeLaAyuda }) {
  return celda.tipo === 'cifra' && dinero !== null ? (
    <Monto valor={celda.valor} moneda={dinero.moneda} />
  ) : (
    celda.texto
  )
}

function Elegida() {
  return (
    <span className="me-2 inline-flex rounded-4xl border border-(--color-primario) px-2 py-0.5 text-(length:--text-xs) font-medium whitespace-nowrap text-(--color-primario-ink)">
      Usada
    </span>
  )
}

function TuVehiculo() {
  return (
    <span className="me-2 inline-flex rounded-4xl bg-(--color-primario) px-2 py-0.5 text-(length:--text-xs) font-medium whitespace-nowrap text-(--color-sobre-primario)">
      Tu vehículo
    </span>
  )
}

function ValorQueLlena({
  nombre,
  alElegir,
  children,
}: {
  nombre: string
  alElegir: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={nombre}
      className="-mx-2 -my-1 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-end rounded-(--radius-sm) px-2 font-medium text-(--color-primario-ink) underline decoration-dotted underline-offset-4 outline-none hover:bg-(--color-paper-dim) focus-visible:shadow-(--shadow-focus)"
      onClick={alElegir}
    >
      {children}
    </button>
  )
}

type PropsDeLaCeldaDeLaFila = {
  celda: CeldaDeTabla
  columna: ColumnaDeTabla
  primera: boolean
  indice: number
  dinero: DineroDeLaAyuda
  eleccion: Eleccion | null
  delVehiculo: boolean
  usada: boolean
  campo: FilaEditadaDeLaAyuda['campo']
}

// El contenido de una celda: su campo si la fila se edita; si no, la cifra como botón si tiene destino y, si no, tal cual (con el `title` del motivo en una cifra que no llena).
function ContenidoDeLaFila({
  celda,
  columna,
  indice,
  dinero,
  eleccion,
  campo,
}: Pick<PropsDeLaCeldaDeLaFila, 'celda' | 'columna' | 'indice' | 'dinero' | 'eleccion' | 'campo'>) {
  const destino = eleccion?.llenaPor.get(columna.clave)
  const contenido = <ContenidoDeLaCelda celda={celda} dinero={dinero} />
  if (campo) {
    return campo(columna)
  }
  if (eleccion && destino && celda.tipo === 'cifra') {
    return (
      <ValorQueLlena
        nombre={eleccion.nombre(destino, celda.valor)}
        alElegir={() => {
          eleccion.alElegir(destino, celda.valor, { fila: indice, columna: columna.clave })
        }}
      >
        {contenido}
      </ValorQueLlena>
    )
  }
  return contenido
}

function CeldaDeLaFila({ primera, delVehiculo, usada, ...resto }: PropsDeLaCeldaDeLaFila) {
  const { celda, columna, eleccion, campo } = resto
  const sinLlenar = !campo && celda.tipo === 'cifra' && !eleccion?.llenaPor.has(columna.clave)
  return (
    <td
      title={sinLlenar && eleccion?.motivo ? eleccion.motivo : undefined}
      className={cn(
        'px-3 py-2 align-top',
        celda.tipo === 'cifra' ? 'text-right whitespace-nowrap tabular-nums' : 'wrap-anywhere',
      )}
    >
      {delVehiculo && primera ? <TuVehiculo /> : null}
      {usada && primera ? <Elegida /> : null}
      <ContenidoDeLaFila {...resto} />
    </td>
  )
}

// Una fila: cada cifra de una columna que llena es un botón que la escribe en su celda (lo que se ve no cambia; el nombre dice qué hace); una que no llena nada dice por qué
// en su `title`. La del vehículo va resaltada y con «Tu vehículo» delante de su primer valor; la última que se usó, también resaltada y con «Usada». Con la edición, sus
// acciones al final, tachada si se quitó y, abierta, sus campos.
export function FilaDeLaAyuda({
  indice,
  fila,
  columnas,
  dinero,
  eleccion,
  delVehiculo,
  usada,
  editada,
}: {
  indice: number
  fila: FilaDeTabla
  columnas: readonly ColumnaDeTabla[]
  dinero: DineroDeLaAyuda
  eleccion: Eleccion | null
  delVehiculo: boolean
  usada: boolean
  editada: FilaEditadaDeLaAyuda | null
}) {
  const { locale } = useRegional()
  return (
    <tr
      data-fila-del-vehiculo={delVehiculo ? '' : undefined}
      data-fila-usada={usada ? '' : undefined}
      data-quitada={editada?.quitada ? '' : undefined}
      className={cn(
        'border-b border-(--color-line) last:border-b-0',
        delVehiculo || usada ? 'bg-(--color-primario-soft)' : 'even:bg-(--color-fila-alterna)',
        editada?.quitada && 'text-(--color-ink-soft) line-through',
      )}
    >
      {columnas.map((columna, j) => (
        <CeldaDeLaFila
          key={columna.clave}
          celda={celdaDeTabla(fila[columna.clave], columna.tipo, locale)}
          columna={columna}
          primera={j === 0}
          indice={indice}
          dinero={dinero}
          eleccion={eleccion}
          delVehiculo={delVehiculo}
          usada={usada}
          campo={editada?.campo ?? null}
        />
      ))}
      {editada ? (
        <td className="px-2 py-1 align-top whitespace-nowrap no-underline">{editada.acciones}</td>
      ) : null}
    </tr>
  )
}

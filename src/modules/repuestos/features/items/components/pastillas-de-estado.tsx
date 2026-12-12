'use client'

import { conteoCorto } from '@/shared/lib/conteo'
import { cn } from 'cn'
import { CLAVE_SIN_FASE, type PastillaDeEstado } from '../../../entities/items/pastillas'

type Props = {
  pastillas: readonly PastillaDeEstado[]
  // La fase elegida (`?fase=`); nulo = todos.
  elegida: string | null
  // Todos los repuestos que trae la hoja y si hay más (el número de «Todos» no es un total exacto).
  total: number
  hayMas: boolean
  alElegir: (clave: string | null) => void
}

const PASTILLA =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-(length:--text-sm) font-medium whitespace-nowrap outline-none focus-visible:shadow-(--shadow-focus) md:min-h-9'

// Una pastilla por cada estado que algún repuesto tiene, con cuántos, y «Todos»: un toque filtra la lista por ese estado (`?fase=`) y otro, o «Todos», lo quita. El nombre del estado y su cuenta van en
// texto (el color sólo acompaña). Se parte en líneas: con el texto al 200 % ninguna ensancha la página.
export function PastillasDeEstado({ pastillas, elegida, total, hayMas, alElegir }: Props) {
  if (pastillas.length === 0) return null
  return (
    <div
      role="group"
      aria-label="Filtrar por estado"
      className="flex min-w-0 flex-wrap items-center gap-2"
    >
      <button
        type="button"
        aria-pressed={elegida === null}
        data-pastilla-de-estado="todos"
        className={cn(
          PASTILLA,
          elegida === null
            ? 'border-(--color-primario) bg-(--color-primario-soft) text-(--color-primario-ink)'
            : 'border-(--color-line-strong) bg-(--color-surface) text-(--color-ink)',
        )}
        onClick={() => {
          alElegir(null)
        }}
      >
        Todos
        <span className="tabular-nums">{conteoCorto({ n: total, hayMas })}</span>
      </button>
      {pastillas.map((pastilla) => {
        const activa = elegida === pastilla.clave
        return (
          <button
            key={pastilla.clave}
            type="button"
            aria-pressed={activa}
            data-pastilla-de-estado={
              pastilla.clave === CLAVE_SIN_FASE ? 'sin-estado' : pastilla.clave
            }
            className={cn(
              PASTILLA,
              activa
                ? 'border-(--color-primario) bg-(--color-primario-soft) text-(--color-primario-ink)'
                : 'border-(--color-line-strong) bg-(--color-surface) text-(--color-ink)',
            )}
            onClick={() => {
              alElegir(activa ? null : pastilla.clave)
            }}
          >
            {pastilla.color === null ? null : (
              <span
                aria-hidden
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: pastilla.color }}
              />
            )}
            {pastilla.nombre}
            <span className="tabular-nums">{pastilla.cuenta}</span>
          </button>
        )
      })}
    </div>
  )
}

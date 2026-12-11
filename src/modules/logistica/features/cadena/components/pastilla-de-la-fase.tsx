import type { Route } from 'next'
import Link from 'next/link'
import { ChevronRightIcon, ClockIcon, LockIcon } from 'lucide-react'
import { cn } from 'cn'
import { conteoCorto } from '@/shared/lib/conteo'
import { claveDeFase, rutaDeLaFase } from '../../../entities/cadena/fase'
import {
  cifraDeLaFase,
  etiquetaDeLaFase,
  nombreDeLaFase,
  textoDeDemorados,
  textoDeTrabados,
  type FaseDelResumen,
} from '../../../entities/cadena/resumen'

type Props = {
  fase: FaseDelResumen
  origenId: string
  // La que entra con Tab y queda a la vista: la primera con vehículos.
  primera: boolean
  // El Modo Live con «Sólo la cadena»: la pastilla se ve igual, sin llevar a su lista.
  sinEnlace: boolean
}

// De una línea: 44 px en el celular (el dedo) y 2 rem desde `md`.
const CAJA =
  'flex h-11 shrink-0 items-center gap-2 rounded-full border border-(--color-line) bg-(--color-surface) px-3 md:h-8'

// El enlace se dice botón: borde y fondo cambian al pasar y al enfocar, y el «›» dice que lleva a otra página.
const BOTON =
  'outline-none transition-colors hover:border-(--color-line-strong) hover:bg-(--color-surface-2) focus-visible:border-(--color-line-strong) focus-visible:bg-(--color-surface-2) focus-visible:shadow-(--shadow-focus)'

// Una fase en la fila de la cadena (`docs/GLOSARIO.md` › «Pastilla de la fase»): su color y su nombre, cuántos vehículos tiene y, con su ícono, su número y su color, cuántos están
// demorados (reloj) y trabados (candado). Es un enlace a la lista de la fase. Una jubilada que aún tiene vehículos va atenuada (borde punteado y tinta suave, que no pierden contraste) y lo dice.
export function PastillaDeLaFase({ fase, origenId, primera, sinEnlace }: Props) {
  const jubilada = fase.activa === false
  const clave = claveDeFase(fase.faseId)
  const contenido = <Contenido fase={fase} conSalida={!sinEnlace} />
  if (sinEnlace) {
    return (
      <div
        data-fase={clave}
        data-primera={primera ? '' : undefined}
        className={cn(CAJA, jubilada && 'border-dashed')}
      >
        {contenido}
      </div>
    )
  }
  return (
    <Link
      href={rutaDeLaFase(origenId, clave) as Route}
      prefetch={false}
      aria-label={etiquetaDeLaFase(fase)}
      data-fase={clave}
      data-primera={primera ? '' : undefined}
      // Un solo Tab entra a la fila; adentro se recorre con las flechas (`DesplazamientoDeLaFila`).
      tabIndex={primera ? 0 : -1}
      className={cn(CAJA, BOTON, jubilada && 'border-dashed')}
    >
      {contenido}
    </Link>
  )
}

function Contenido({ fase, conSalida }: { fase: FaseDelResumen; conSalida: boolean }) {
  const jubilada = fase.activa === false
  const demorados = textoDeDemorados(fase.demorados)
  const trabados = textoDeTrabados(fase.trabados)
  const nombre = nombreDeLaFase(fase)
  const tinta = jubilada ? 'text-(--color-ink-soft)' : 'text-(--color-ink)'
  return (
    <>
      <span
        aria-hidden
        className={cn('size-2.5 shrink-0 rounded-full', jubilada && 'opacity-50')}
        style={{ backgroundColor: fase.color ?? 'var(--viz-series-1)' }}
      />
      <span
        title={nombre}
        className={cn('max-w-40 min-w-0 truncate text-(length:--text-sm) font-medium', tinta)}
      >
        {nombre}
      </span>
      <span className={cn('shrink-0 text-(length:--text-sm) tabular-nums', tinta)}>
        {cifraDeLaFase(fase)}
      </span>
      {jubilada ? (
        <span className="shrink-0 text-(length:--text-xs) text-(--color-ink-soft)">Jubilada</span>
      ) : null}
      {demorados !== null && fase.demorados !== null ? (
        <span
          title={demorados}
          className="flex shrink-0 items-center gap-0.5 text-(length:--text-xs) font-medium text-(--color-aviso-ink) tabular-nums"
        >
          <ClockIcon aria-hidden className="size-3.5" />
          {conteoCorto(fase.demorados)}
        </span>
      ) : null}
      {trabados !== null && fase.trabados !== null ? (
        <span
          title={trabados}
          className="flex shrink-0 items-center gap-0.5 text-(length:--text-xs) font-medium text-(--color-peligro-ink) tabular-nums"
        >
          <LockIcon aria-hidden className="size-3.5" />
          {conteoCorto(fase.trabados)}
        </span>
      ) : null}
      {conSalida ? (
        <ChevronRightIcon aria-hidden className="-mr-1 size-3.5 shrink-0 text-(--color-ink-soft)" />
      ) : null}
    </>
  )
}

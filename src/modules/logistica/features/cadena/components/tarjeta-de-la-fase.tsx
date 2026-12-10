import type { Route } from 'next'
import Link from 'next/link'
import { ChevronRightIcon } from 'lucide-react'
import { cn } from 'cn'
import { claveDeFase, rutaDeLaFase } from '../../../entities/cadena/fase'
import {
  cifraDeLaFase,
  etiquetaDeLaFase,
  nombreDeLaFase,
  textoDeDemorados,
  textoDeTrabados,
  type FaseDelResumen,
} from '../../../entities/cadena/resumen'
import { ANCHO_DE_LA_TARJETA } from './caja-de-la-fila'

type Props = {
  fase: FaseDelResumen
  origenId: string
  // La que entra con Tab y queda a la vista: la primera con vehículos.
  primera: boolean
  // El Modo Live con «Sólo la cadena»: la tarjeta se ve igual, sin llevar a su lista.
  sinEnlace: boolean
}

const CAJA = `flex h-full flex-col gap-1 overflow-hidden rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-3 ${ANCHO_DE_LA_TARJETA}`

// El enlace se dice botón: borde y fondo cambian al pasar y al enfocar, y el «›» dice que lleva a otra página.
const BOTON =
  'outline-none transition-colors hover:border-(--color-line-strong) hover:bg-(--color-surface-2) focus-visible:border-(--color-line-strong) focus-visible:bg-(--color-surface-2) focus-visible:shadow-(--shadow-focus)'

// Una fase en la fila de la cadena (`docs/GLOSARIO.md` › «Tarjeta de la fase»): su color y su nombre, cuántos vehículos tiene y, en texto con su color, cuántos están demorados y
// trabados. Es un enlace a la lista de la fase. Una jubilada que aún tiene vehículos va atenuada (borde punteado y tinta suave, que no pierden contraste) y lo dice.
export function TarjetaDeLaFase({ fase, origenId, primera, sinEnlace }: Props) {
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
  return (
    <>
      <span className="flex min-w-0 items-center gap-1.5">
        <span
          aria-hidden
          className={cn('size-2.5 shrink-0 rounded-full', jubilada && 'opacity-50')}
          style={{ backgroundColor: fase.color ?? 'var(--viz-series-1)' }}
        />
        <span
          title={nombre}
          className={cn(
            'min-w-0 flex-1 truncate text-(length:--text-sm) font-medium',
            jubilada ? 'text-(--color-ink-soft)' : 'text-(--color-ink)',
          )}
        >
          {nombre}
        </span>
        {conSalida ? (
          <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-(--color-ink-soft)" />
        ) : null}
      </span>
      <span className="flex items-baseline gap-2">
        <span
          className={cn(
            'text-2xl font-semibold tabular-nums',
            jubilada ? 'text-(--color-ink-soft)' : 'text-(--color-ink)',
          )}
        >
          {cifraDeLaFase(fase)}
        </span>
        {jubilada ? (
          <span className="text-(length:--text-xs) text-(--color-ink-soft)">Jubilada</span>
        ) : null}
      </span>
      {demorados !== null ? (
        <span className="truncate text-(length:--text-xs) text-(--color-aviso-ink)">
          {demorados}
        </span>
      ) : null}
      {trabados !== null ? (
        <span className="truncate text-(length:--text-xs) text-(--color-peligro-ink)">
          {trabados}
        </span>
      ) : null}
    </>
  )
}

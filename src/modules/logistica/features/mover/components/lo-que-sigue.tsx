import { cn } from 'cn'
import type { CaminoQueSigue, PasoDelCamino } from '../../../entities/mover/camino-que-sigue'
import { PuntoDeLaFase } from './punto-de-la-fase'

// Sólo si sobra lugar en la columna (`@container quefalta`, de alto): según cuántos renglones haya encima (uno, dos, o más).
const SI_SOBRA_LUGAR = [
  '[@container_quefalta_(min-height:18rem)]:block',
  '[@container_quefalta_(min-height:29rem)]:block',
  '[@container_quefalta_(min-height:40rem)]:block',
] as const

const NOMBRE: Record<PasoDelCamino['momento'], string> = {
  actual: 'font-medium text-(--color-ink)',
  siguiente: 'text-(--color-ink-soft)',
  despues: 'text-(--color-ink-faint)',
}

// El camino que sigue, en una línea de puntos: dónde está, a dónde va y lo que viene después, apagado. Sólo se mira: no se toca.
export function LoQueSigue({ camino, renglones }: { camino: CaminoQueSigue; renglones: number }) {
  const lugar = SI_SOBRA_LUGAR[Math.min(Math.max(renglones, 1), SI_SOBRA_LUGAR.length) - 1]
  return (
    <div className={cn('mt-2 hidden', lugar)} data-lo-que-sigue>
      <p className="mb-2 text-(length:--text-sm) leading-5 text-(--color-ink-faint)">
        El camino que sigue
      </p>
      <ol aria-label="El camino que sigue" className="flex min-w-0">
        {camino.pasos.map((paso, i) => (
          <li
            key={paso.clave}
            aria-current={paso.momento === 'actual' ? 'step' : undefined}
            className="relative grid min-w-0 flex-1 justify-items-center gap-1"
          >
            {i < camino.pasos.length - 1 || camino.sigue ? (
              <span
                aria-hidden
                className="absolute top-1.5 right-[calc(-50%+0.625rem)] left-[calc(50%+0.625rem)] border-t-2 border-dotted border-(--color-line)"
              />
            ) : null}
            <PuntoDeLaFase
              color={paso.color}
              className={paso.momento === 'despues' ? 'opacity-40' : undefined}
            />
            <span
              className={cn(
                'max-w-full truncate px-1 text-(length:--text-sm) leading-5',
                NOMBRE[paso.momento],
              )}
              title={paso.nombre}
            >
              {paso.nombre}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

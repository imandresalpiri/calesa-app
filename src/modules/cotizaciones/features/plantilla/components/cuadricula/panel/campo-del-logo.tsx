'use client'

import { cn } from 'cn'
import Image from 'next/image'
import { useId } from 'react'
import { Button } from '@/shared/ui/button'
import type { ContenidoDeLaCelda } from '../../../../../entities/cuadricula-de-la-tarjeta'
import {
  contenidoDelLogo,
  opcionesDelLogo,
  type OpcionDelLogo,
} from '../../../../../entities/plantilla/edicion/logo'
import { LOGO_ELEGIDO_YA_NO_ESTA, VARIANTE_OSCURA } from '../../../../../entities/variante-del-logo'
import { useLogosParaElegir } from '../../../hooks/use-logos-para-elegir'

// Lo que «Cuál logo» necesita del editor: el origen (la action pide el permiso en él) y cuántas variantes propias dibuja la página (sólo para que el esqueleto mida
// lo mismo que la lista; sin saberlo, ninguna).
export type LogosDelPanel = { origenId: string; propias: number }

type Props = {
  logos: LogosDelPanel
  // La variante de la celda; sin ella, la Principal.
  variante: string | undefined
  alCambiar: (contenido: ContenidoDeLaCelda) => void
}

const DAMERO =
  'bg-[repeating-conic-gradient(var(--color-surface-2)_0%_25%,var(--color-surface)_0%_50%)] bg-[length:12px_12px]'
const CAJA =
  'flex size-14 items-center justify-center overflow-hidden rounded-(--radius-md) border border-(--color-line)'
const GRILLA = 'grid min-w-0 grid-cols-3 gap-2'
const NOMBRE = 'block w-full truncate text-(length:--text-xs) text-(--color-ink-soft)'

function Opcion({
  opcion,
  grupo,
  alElegir,
}: {
  opcion: OpcionDelLogo
  grupo: string
  alElegir: () => void
}) {
  const motivo = useId()
  return (
    <label
      className={cn(
        'grid min-w-0 justify-items-center gap-1 rounded-(--radius-md) p-1 text-center has-checked:bg-(--color-surface-2) has-checked:ring-2 has-checked:ring-(--color-ink) has-focus-visible:shadow-(--shadow-focus)',
        opcion.apagada === null ? 'cursor-pointer' : 'cursor-not-allowed',
      )}
      data-opcion-del-logo={opcion.id}
    >
      <input
        type="radio"
        name={grupo}
        value={opcion.id}
        checked={opcion.elegida}
        disabled={opcion.apagada !== null}
        aria-describedby={opcion.apagada === null ? undefined : motivo}
        onChange={alElegir}
        className="sr-only"
      />
      <span
        className={cn(
          opcion.id === VARIANTE_OSCURA && 'dark',
          DAMERO,
          CAJA,
          'text-[0.625rem] leading-tight text-(--color-ink-faint)',
          opcion.apagada !== null && 'opacity-50',
        )}
      >
        {opcion.url === null ? (
          'Sin logo'
        ) : (
          <Image
            src={opcion.url}
            alt=""
            width={56}
            height={56}
            unoptimized
            loading="lazy"
            className="size-full object-contain p-0.5"
          />
        )}
      </span>
      <span className={NOMBRE}>{opcion.nombre}</span>
      {opcion.apagada === null ? null : (
        <span id={motivo} className="text-(length:--text-xs) text-(--color-ink-soft)">
          {opcion.apagada}
        </span>
      )}
    </label>
  )
}

// Mientras se leen: tantas miniaturas punteadas como opciones habrá (las dos fijas y las propias que dibuja la página), del mismo alto: nada salta al llegar.
function Esqueleto({ cuantas }: { cuantas: number }) {
  return (
    <div className={GRILLA} data-logos-leyendo="">
      <span className="sr-only" role="status">
        Leyendo los logos…
      </span>
      {Array.from({ length: cuantas }, (_, i) => (
        <span key={i} className="grid min-w-0 justify-items-center gap-1 p-1" aria-hidden>
          <span className={cn(CAJA, 'border-dashed')} />
          <span className={cn(NOMBRE, 'invisible')}>Logo</span>
        </span>
      ))}
    </div>
  )
}

// «Cuál logo» de una celda con «Contenido: Logo»: los logos de la empresa en miniatura sobre el damero, con su nombre (los fijos primero), leídos cada vez que se monta.
// Radios nativos: las flechas cambian de uno a otro y elegir es un paso del historial. La oscura sin archivo va apagada con su motivo; si la variante de la celda ya
// no está, lo dice y ninguna va marcada. Si la lectura falla, lo dice con «Reintentar» y la celda no cambia.
export function CampoDelLogo({ logos, variante, alCambiar }: Props) {
  const grupo = useId()
  const { lectura, reintentar } = useLogosParaElegir(logos.origenId)
  if (lectura.estado === 'leyendo') return <Esqueleto cuantas={2 + logos.propias} />
  if (lectura.estado === 'fallo') {
    return (
      <div
        className="grid min-h-20 content-center justify-items-start gap-2 rounded-(--radius-md) border border-(--color-line) p-3"
        data-logos-sin-leer=""
      >
        <p className="text-(length:--text-sm)">No se pudieron leer los logos.</p>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 md:min-h-8"
          onClick={reintentar}
        >
          Reintentar
        </Button>
      </div>
    )
  }
  const { opciones, yaNoEsta } = opcionesDelLogo(lectura.dato, variante)
  return (
    <div className="grid min-w-0 gap-2">
      {yaNoEsta ? (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)" data-logo-ya-no-esta="">
          {LOGO_ELEGIDO_YA_NO_ESTA}
        </p>
      ) : null}
      <div role="radiogroup" aria-label="Cuál logo" className={GRILLA}>
        {opciones.map((o) => (
          <Opcion
            key={o.id}
            opcion={o}
            grupo={grupo}
            alElegir={() => {
              alCambiar(contenidoDelLogo(o.id))
            }}
          />
        ))}
      </div>
    </div>
  )
}

import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react'
import type { Alineacion } from '@/shared/lib/rejilla/grupos'
import { A_TAMANO_REAL } from './marco-escalado'

const MARCA = {
  arriba: { Icono: ArrowUpIcon, texto: 'Va arriba' },
  abajo: { Icono: ArrowDownIcon, texto: 'Va abajo' },
} as const

// La marca de una pieza del lienzo que no sigue a su contenedor: una flecha chica en su esquina, que dice de qué lado va al pasar el puntero. Va dentro del botón
// que elige la pieza (no es otro blanco), salvo en una tarjeta del acomodo (el bloque taparía lo de adentro: va a su lado), y lo describe con su texto: un
// `title` solo no llega a la descripción.
export function MarcaDeVa({ id, va }: { id: string; va: Alineacion | null }) {
  if (va === null) return null
  const { Icono, texto } = MARCA[va]
  return (
    <span
      id={id}
      title={texto}
      data-va={va}
      className={`${A_TAMANO_REAL} absolute -top-2 -left-2 flex size-4 items-center justify-center rounded-full border border-(--color-line-strong) bg-(--color-surface) text-(--color-ink-soft)`}
    >
      <Icono aria-hidden className="size-3" />
      <span className="sr-only">{texto}</span>
    </span>
  )
}

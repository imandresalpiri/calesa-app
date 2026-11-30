'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRef } from 'react'
import { conVuelta } from '@/shared/lib/rutas'
import { PistaDeDesborde } from '@/shared/ui/pista-de-desborde'
import { useDesborde } from '@/shared/ui/use-desborde'
import { rutaDeLaHoja } from '../../../entities/ruta-de-la-hoja'

type Props = {
  origenes: readonly { id: string; nombre: string; color: string }[]
  actual: string
  leadId: string | null
  // La pantalla a la que vuelve la hoja (`returnTo`, ya validado): cambiar de origen la conserva, y «Volver» sigue ahí.
  volverA?: string | null
}

// Una opción por origen donde la persona cotiza, en un control segmentado (la elegida, con el acento suave). Los nombres y colores salen de la fila del origen. Son enlaces: cambiar de origen vuelve a leer la hoja de ese
// origen (cada una tiene su fórmula) y conservan el lead y `returnTo`. Se desplaza de costado con la pista de que sigue.
export function PestanasDeOrigen({ origenes, actual, leadId, volverA = null }: Props) {
  const lista = useRef<HTMLUListElement>(null)
  const desborde = useDesborde(lista)
  return (
    <nav aria-label="Orígenes" className="relative max-w-full min-w-0">
      <ul
        ref={lista}
        className="inline-flex max-w-full gap-0.5 overflow-x-auto rounded-4xl border border-(--color-line) bg-(--color-surface) p-0.5"
      >
        {origenes.map((origen) => (
          <li key={origen.id}>
            <Link
              href={conVuelta(rutaDeLaHoja({ origen: origen.id, lead: leadId }), volverA) as Route}
              prefetch={false}
              aria-current={origen.id === actual ? 'page' : undefined}
              className="flex min-h-11 items-center gap-2 rounded-4xl px-3 text-(length:--text-sm) whitespace-nowrap text-(--color-ink-soft) outline-none hover:text-(--color-ink) focus-visible:shadow-(--shadow-focus) aria-[current=page]:bg-(--color-primario-soft) aria-[current=page]:font-medium aria-[current=page]:text-(--color-primario-ink) md:pointer-fine:min-h-8"
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: origen.color }}
              />
              {origen.nombre}
            </Link>
          </li>
        ))}
      </ul>
      <PistaDeDesborde {...desborde} />
    </nav>
  )
}

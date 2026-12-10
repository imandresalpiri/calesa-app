'use client'

import { PlusIcon } from 'lucide-react'
import { cn } from 'cn'
import { Button } from '@/shared/ui/button'
import {
  textoDeContacto,
  textoDeOportunidades,
  type UrgenciaDeContacto,
} from '../../../entities/tarjeta-de-lead'

// El fondo y el color del texto de la parte derecha según la urgencia: rojizo si hace mucho (o nunca), de aviso si hace una semana, neutro si es reciente.
// Nunca sólo color: «Hace 21 días» o «Nunca contactado» lo dicen con palabras.
const FONDO: Record<UrgenciaDeContacto, string> = {
  alta: 'bg-(--color-peligro-soft) text-(--color-peligro-ink)',
  media: 'bg-(--color-aviso-soft) text-(--color-aviso-ink)',
  baja: 'bg-(--color-surface-2) text-(--color-ink)',
}

type Props = {
  dias: number | null
  urgencia: UrgenciaDeContacto
  // «sin seguimientos» o el tipo del último; nulo si no se puede decir (privado de otra persona).
  detalle: string | null
  // Las oportunidades abiertas de quien mira (nulo si no se leyeron).
  oportunidades: number | null
  // «Primer contacto» si el lead no tiene seguimientos.
  primerContacto: boolean
  alAnotar: () => void
  // Por qué no puede anotar (sin permiso o sin el lead en la cartera): va en el lugar del botón. Nulo si puede.
  motivo: string | null
}

// La parte derecha de la tarjeta de un lead: cuánto hace que no se le contacta (lo más grande de la tarjeta), el tipo del último seguimiento, sus
// oportunidades abiertas y, abajo y a todo el ancho, «+ Nuevo seguimiento» (o «+ Primer contacto»), que abre el panel de anotar sobre este lead.
// En dos partes va en columna, repartida en todo el alto; apilada, el texto y el botón van lado a lado si caben. Cada línea reserva su alto (apilada, el
// texto también el de dos líneas del grande): todas las tarjetas miden lo mismo diga lo que diga.
// Su fondo llega al borde de la tarjeta: los márgenes negativos comen el relleno de `<TarjetaDeLista>` (`p-3`) y las esquinas siguen su radio (menos el px del
// borde). En dos partes toca arriba, abajo y la derecha; apilada, los costados y abajo, y repite la línea de «último visto», que si no quedaría tapada.
export function ContactoDeTarjeta({
  dias,
  urgencia,
  detalle,
  oportunidades,
  primerContacto,
  alAnotar,
  motivo,
}: Props) {
  return (
    <div
      data-urgencia={urgencia}
      className={cn(
        'flex min-w-0 flex-wrap items-center gap-3 p-3 @2xl:flex-col @2xl:flex-nowrap @2xl:items-stretch @2xl:justify-between',
        '-mx-3 -mb-3 rounded-b-[calc(var(--radius-card)-1px)] @2xl:-mt-3 @2xl:ml-0 @2xl:rounded-tr-[calc(var(--radius-card)-1px)] @2xl:rounded-bl-none',
        '@max-2xl:in-data-[visto=ultimo]:shadow-[inset_3px_0_0_var(--color-primario-ink)]',
        FONDO[urgencia],
      )}
    >
      <div className="grid min-h-28 min-w-0 grow basis-40 content-center gap-1 @2xl:min-h-0 @2xl:grow-0 @2xl:basis-auto">
        {/* En dos partes deja a la derecha el lugar del «⋯» sobrepuesto (en px: el botón no crece con el texto). Con el texto al 200 % (menos de 16 rem)
            baja un escalón: «contactado» tiene que entrar entero. */}
        <p className="line-clamp-2 text-(length:--text-2xl) leading-tight font-bold [overflow-wrap:anywhere] @max-[16rem]:text-(length:--text-xl) @2xl:pr-[40px]">
          {textoDeContacto(dias)}
        </p>
        <p className="min-h-4 truncate text-(length:--text-xs) leading-4">{detalle}</p>
        <p className="min-h-4 font-mono text-(length:--text-xs) leading-4 tracking-widest uppercase">
          {textoDeOportunidades(oportunidades)}
        </p>
      </div>
      <div className="flex min-h-[44px] min-w-0 grow basis-44 items-center md:min-h-9 @2xl:grow-0 @2xl:basis-auto">
        {motivo === null ? (
          <Button
            type="button"
            size="lg"
            className="h-auto min-h-[44px] w-full py-1 whitespace-normal md:min-h-9"
            onClick={alAnotar}
          >
            <PlusIcon aria-hidden />
            {primerContacto ? 'Primer contacto' : 'Nuevo seguimiento'}
          </Button>
        ) : (
          <p className="text-(length:--text-xs) leading-4">{motivo}</p>
        )}
      </div>
    </div>
  )
}

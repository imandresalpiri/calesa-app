'use client'

import { PlusIcon } from 'lucide-react'
import { cn } from 'cn'
import { Button } from '@/shared/ui/button'
import {
  resumenDeContacto,
  textoDeOportunidades,
  type UrgenciaDeContacto,
} from '../../../entities/tarjeta-de-lead'

// El fondo de la parte derecha según la urgencia: rojizo si hace mucho (o nunca), de aviso si hace una semana, neutro si es reciente. Nunca sólo color: el número
// y «días sin contacto» (o «Nunca contactado») lo dicen con palabras.
const FONDO: Record<UrgenciaDeContacto, string> = {
  alta: 'bg-(--color-peligro-soft) text-(--color-peligro-ink)',
  media: 'bg-(--color-aviso-soft) text-(--color-aviso-ink)',
  baja: 'bg-(--color-surface-2) text-(--color-ink)',
}

type Props = {
  dias: number | null
  urgencia: UrgenciaDeContacto
  // Las oportunidades abiertas de quien mira (nulo si no se leyeron).
  oportunidades: number | null
  // «Primer contacto» si el lead no tiene seguimientos.
  primerContacto: boolean
  // Nulo sin permiso o sin el lead en la cartera: sin botón.
  alAnotar: (() => void) | null
}

// La parte derecha de la tarjeta de un lead: cuánto hace que no se le contacta (número grande y qué es), sus oportunidades abiertas y el botón «+ Nuevo
// seguimiento» (o «+ Primer contacto»), que abre el panel de anotar sobre este lead. Mide lo mismo con o sin botón.
// Su fondo llega al borde de la tarjeta: los márgenes negativos comen el relleno de `<TarjetaDeLista>` (`p-3`) y las esquinas siguen su radio (menos el px del
// borde). En dos partes toca arriba, abajo y la derecha; apilada, los costados y abajo, y repite la línea de «último visto», que si no quedaría tapada.
export function ContactoDeTarjeta({
  dias,
  urgencia,
  oportunidades,
  primerContacto,
  alAnotar,
}: Props) {
  const resumen = resumenDeContacto(dias)
  const dichoDeOportunidades = textoDeOportunidades(oportunidades)
  return (
    <div
      data-urgencia={urgencia}
      className={cn(
        'flex min-w-0 flex-col items-start justify-center gap-1 p-3',
        '-mx-3 -mb-3 rounded-b-[calc(var(--radius-card)-1px)] @2xl:-mt-3 @2xl:ml-0 @2xl:rounded-tr-[calc(var(--radius-card)-1px)] @2xl:rounded-bl-none',
        '@max-2xl:in-data-[visto=ultimo]:shadow-[inset_3px_0_0_var(--color-primario-ink)]',
        FONDO[urgencia],
      )}
    >
      {resumen.numero === null ? null : (
        <span className="text-4xl leading-none font-bold tabular-nums">{resumen.numero}</span>
      )}
      <span className="text-(length:--text-sm) font-medium">{resumen.texto}</span>
      {dichoDeOportunidades === null ? null : (
        <span className="font-mono text-(length:--text-xs) tracking-wide uppercase">
          {dichoDeOportunidades}
        </span>
      )}
      {alAnotar === null ? null : (
        <Button type="button" className="mt-1 min-h-[44px] md:min-h-8" onClick={alAnotar}>
          <PlusIcon aria-hidden />
          {primerContacto ? 'Primer contacto' : 'Nuevo seguimiento'}
        </Button>
      )}
    </div>
  )
}

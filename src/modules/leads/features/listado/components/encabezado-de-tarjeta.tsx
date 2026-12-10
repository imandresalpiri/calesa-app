'use client'

import { cn } from 'cn'
import { EnlaceDeLaFila } from '@/shared/ui/lista'
import type { TipoDeLeadEnCatalogo } from '../../../entities/catalogos'
import type { FilaDeLead } from '../../../entities/listado'
import type { Marcas } from '../../marcas/hooks/use-marcas'
import { BadgeDeTipo } from './badge-de-tipo'
import { BotonFavorito } from './marcas-de-tarjeta'
import { rutaDeLaFicha } from './tipos'
import { VistoDeLaTarjeta } from './visto-de-la-tarjeta'

// Lo primero de la tarjeta: el punto de «sin ver», el nombre (lo más grande de la izquierda y el enlace a la ficha; tachado si quien mira lo tachó),
// la estrella de favorito y el tipo. El nombre es semibold también ya visto (sin ver sigue en negrita) y se corta con «…»; con el texto al 200 %
// (menos de 16 rem) todo se apila y el nombre ocupa hasta dos líneas. Apilada la tarjeta, reserva a la derecha el hueco del «⋯» sobrepuesto (en px: el
// botón no crece con el texto); en dos partes, la esquina cae sobre la de la derecha.
export function EncabezadoDeTarjeta({
  lead,
  tipo,
  marcas,
}: {
  lead: FilaDeLead
  tipo: TipoDeLeadEnCatalogo | null
  marcas: Marcas
}) {
  return (
    <div
      data-encabezado-de-lead=""
      className="flex min-w-0 items-center gap-2 pr-[44px] @max-[16rem]:flex-col @max-[16rem]:items-start @2xl:pr-0"
    >
      <VistoDeLaTarjeta id={lead.id} solo="punto" />
      <EnlaceDeLaFila
        href={rutaDeLaFicha(lead.id)}
        nombre={lead.nombre}
        className={cn(
          'min-w-0 truncate text-(length:--text-xl) font-semibold! text-(--color-ink) in-data-[visto=nuevo]:font-bold! @max-[16rem]:line-clamp-2 @max-[16rem]:[overflow-wrap:anywhere] @max-[16rem]:whitespace-normal',
          marcas.marcas.estaTachado &&
            'text-(--color-ink-soft) line-through decoration-(--color-ink-faint)',
        )}
      >
        {lead.nombre}
      </EnlaceDeLaFila>
      <BotonFavorito marcas={marcas} nombre={lead.nombre} />
      <BadgeDeTipo tipo={tipo} enLista className="max-w-[40%] @max-[16rem]:max-w-full" />
    </div>
  )
}

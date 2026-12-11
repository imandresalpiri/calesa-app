'use client'

import { PhoneIcon } from 'lucide-react'
import { cn } from 'cn'
import { EnlaceDeLaFila } from '@/shared/ui/lista'
import type { TipoDeLeadEnCatalogo } from '../../../entities/catalogos'
import type { FilaDeLead } from '../../../entities/listado'
import { BotonFavorito } from '../../marcas/components/botones-de-marcas'
import type { Marcas } from '../../marcas/hooks/use-marcas'
import { BadgeDeTipo } from './badge-de-tipo'
import { telefonoDeLista } from './telefono-de-lista'
import { rutaDeLaFicha } from './tipos'
import { VistoDeLaTarjeta } from './visto-de-la-tarjeta'

// Quién es y cómo contactarlo: el punto de «sin ver», el nombre (lo más grande de la izquierda y el enlace a la ficha; tachado si quien mira lo tachó),
// la estrella de favorito, el tipo y, en su línea, el teléfono. El nombre es semibold también ya visto (sin ver sigue en negrita) y se corta con «…».
// El tipo va en la línea del nombre; bajo 28 rem (el celular) baja al final de la del teléfono para que el nombre tenga lugar. Con el texto al 200 %
// (menos de 16 rem) todo se apila y el nombre ocupa hasta dos líneas. Apilada la tarjeta, reserva a la derecha el hueco del «⋯» sobrepuesto (en px: el
// botón no crece con el texto); en dos partes, la esquina cae sobre la de la derecha.
export function EncabezadoDeTarjeta({
  lead,
  tipo,
  marcas,
  codigoDePais,
}: {
  lead: FilaDeLead
  tipo: TipoDeLeadEnCatalogo | null
  marcas: Marcas
  codigoDePais: string | null
}) {
  return (
    <div
      data-encabezado-de-lead=""
      className="grid min-w-0 grid-cols-[minmax(0,max-content)_auto_auto_minmax(0,1fr)] items-center gap-x-1 gap-y-2 pr-[44px] @max-[16rem]:flex @max-[16rem]:flex-col @max-[16rem]:items-start @2xl:pr-0"
    >
      <div className="flex min-w-0 items-center gap-2 @max-[16rem]:max-w-full">
        <VistoDeLaTarjeta id={lead.id} solo="punto" />
        <EnlaceDeLaFila
          href={rutaDeLaFicha(lead.id)}
          nombre={lead.nombre}
          className={cn(
            'min-w-0 truncate text-(length:--text-xl) font-semibold! text-(--color-ink) in-data-[visto=nuevo]:font-bold! @max-[16rem]:line-clamp-2 @max-[16rem]:max-w-full @max-[16rem]:[overflow-wrap:anywhere] @max-[16rem]:whitespace-normal',
            marcas.marcas.estaTachado &&
              'text-(--color-ink-soft) line-through decoration-(--color-ink-faint)',
          )}
        >
          {lead.nombre}
        </EnlaceDeLaFila>
      </div>
      <BotonFavorito marcas={marcas} etiqueta={`Favorito: ${lead.nombre}`} />
      <BadgeDeTipo
        tipo={tipo}
        enLista
        className="@max-md:col-span-full @max-md:row-start-2 @max-md:max-w-[40%] @max-md:justify-self-end @max-[16rem]:max-w-full @max-md:@min-[16rem]:-mr-[44px] @md:max-w-48"
      />
      <p className="col-span-full row-start-2 flex h-5 min-w-0 items-center gap-1.5 justify-self-start text-(length:--text-sm) text-(--color-ink) tabular-nums @max-md:max-w-[60%] @max-[16rem]:max-w-full">
        <PhoneIcon aria-hidden className="size-3.5 shrink-0 text-(--color-ink-soft)" />
        <span className="min-w-0 truncate">{telefonoDeLista(lead.telefono, codigoDePais)}</span>
      </p>
    </div>
  )
}

'use client'

import { NumeroDeLead } from '@/shared/ui/numero-de-lead'
import type { TipoDeLeadEnCatalogo } from '../../../entities/catalogos'
import type { Etiqueta } from '../../../entities/etiqueta'
import type { FilaDeLead } from '../../../entities/listado'
import { InsigniasDeMarcas } from '../../marcas/components/insignias-de-marcas'
import type { Marcas } from '../../marcas/hooks/use-marcas'
import type { useCambiarTipo } from '../hooks/use-cambiar-tipo'
import { BotonTachar } from '../../marcas/components/botones-de-marcas'
import { CambiarTipo } from './cambiar-tipo'
import { ChipDelDueno } from './chip-del-dueno'
import { CoincidenciaDelNumero } from './coincidencia-del-numero'
import { VistoDeLaTarjeta } from './visto-de-la-tarjeta'

// Cuántas etiquetas muestra la tarjeta antes de «+N».
const ETIQUETAS_A_LA_VISTA = 2

type Props = {
  lead: FilaDeLead
  marcas: Marcas
  etiquetas: readonly Etiqueta[]
  usuarioId: string
  numeroBuscado: number | null
  tipos: readonly TipoDeLeadEnCatalogo[]
  // Nulo sin permiso o sin el lead en la cartera: sin «Cambiar tipo».
  cambio: ReturnType<typeof useCambiarTipo> | null
}

// El pie de la tarjeta, chico y en gris: número, dueño, etiquetas, «Último visto»/«Visto», «Cambiar tipo» y tachar. Los datos van en una sola línea
// (las etiquetas se cortan antes que partirla: todas las tarjetas miden lo mismo) y, bajo 48 rem, las acciones van en la de abajo. Con el texto al 200 %
// los datos se parten en líneas.
export function PieDeLaTarjeta(props: Props) {
  const { lead, marcas, etiquetas, usuarioId, numeroBuscado, tipos, cambio } = props
  return (
    <div className="mt-auto flex min-w-0 flex-col gap-x-2 text-(length:--text-xs) text-(--color-ink-soft) @3xl:flex-row @3xl:items-center">
      <div className="flex min-h-6 min-w-0 flex-1 items-center gap-x-2 gap-y-1 overflow-hidden whitespace-nowrap @max-[16rem]:flex-wrap">
        <NumeroDeLead numeros={lead.numeros} className="tabular-nums" />
        <CoincidenciaDelNumero
          numeros={lead.numeros}
          buscado={numeroBuscado}
          className="whitespace-normal"
        />
        <ChipDelDueno
          duenoId={lead.duenoId}
          duenoNombre={lead.tarjeta?.duenoNombre ?? null}
          usuarioId={usuarioId}
        />
        <InsigniasDeMarcas
          marcas={marcas.marcas}
          etiquetas={etiquetas}
          conFavorito={false}
          maximoDeEtiquetas={ETIQUETAS_A_LA_VISTA}
          className="min-w-0 flex-nowrap @max-[16rem]:flex-wrap"
        />
        <VistoDeLaTarjeta id={lead.id} solo="texto" />
      </div>
      <div className="flex min-h-[44px] shrink-0 items-center justify-between gap-1 md:min-h-8 @3xl:justify-end">
        {cambio ? <CambiarTipo lead={lead} tipos={tipos} cambio={cambio} /> : null}
        <span className="ml-auto flex">
          <BotonTachar marcas={marcas} etiqueta={`Tachar a ${lead.nombre}`} />
        </span>
      </div>
    </div>
  )
}

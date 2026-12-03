'use client'

import type { DestinoConVista } from '@/modules/flujos/client'
import { Button } from '@/shared/ui/button'
import {
  textoDeMoverA,
  textoDeVerQueFalta,
  type RenglonDeDestino,
} from '../../../entities/mover/renglon-de-destino'

type Props = {
  destino: DestinoConVista
  renglon: RenglonDeDestino
  // La unidad no tiene fase: mover es «a la fase inicial».
  sinFase: boolean
  enLinea: boolean
  // La línea viva que dice «Sin conexión…»: el botón apagado la nombra.
  idSinConexion: string
  alVer: () => void
  alMover: () => void
  releer: () => void
}

function botonDe({ destino, renglon, sinFase, alVer, alMover, releer }: Props) {
  switch (renglon.boton) {
    case 'mover':
      return { texto: 'Mover', nombre: textoDeMoverA(destino.nombre, sinFase), alTocar: alMover }
    case 'ver':
      return { texto: 'Ver qué falta', nombre: textoDeVerQueFalta(destino.nombre), alTocar: alVer }
    case 'reintentar':
      return { texto: 'Reintentar', nombre: `Reintentar «${destino.nombre}»`, alTocar: releer }
  }
}

// Un destino de «Qué falta» (`docs/GLOSARIO.md` › «Renglón de destino»): de alto fijo, su nombre, si está listo o cuánto le falta y un solo botón. Lo demás va en su modal.
export function RenglonDeUnDestino(props: Props) {
  const { destino, renglon, enLinea, idSinConexion } = props
  const boton = botonDe(props)
  return (
    <li
      className="flex h-16 items-center gap-2 rounded-(--radius-md) border border-(--color-line) px-3"
      data-destino={destino.faseId}
      data-renglon={renglon.tipo}
    >
      <span
        aria-hidden
        className="size-3 shrink-0 rounded-full"
        style={{ backgroundColor: destino.color }}
      />
      <div className="min-w-0 flex-1">
        <h3
          className="truncate text-(length:--text-base) leading-6 font-medium text-(--color-ink)"
          title={destino.nombre}
        >
          {destino.nombre}
        </h3>
        <p
          className={
            renglon.tipo === 'listo'
              ? 'truncate text-(length:--text-sm) leading-5 font-medium text-(--color-positivo-ink)'
              : 'truncate text-(length:--text-sm) leading-5 text-(--color-ink-soft)'
          }
        >
          {renglon.texto}
        </p>
      </div>
      <Button
        variant={renglon.boton === 'mover' ? 'default' : 'outline'}
        className="min-h-11 shrink-0 md:min-h-9"
        aria-label={boton.nombre}
        disabled={!enLinea}
        aria-describedby={enLinea ? undefined : idSinConexion}
        onClick={boton.alTocar}
      >
        {boton.texto}
      </Button>
    </li>
  )
}

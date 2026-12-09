'use client'

import type { DestinoConVista } from '@/modules/flujos/client'
import { Button } from '@/shared/ui/button'
import {
  botonDeVerQueFalta,
  explicacionDelDestino,
  nombreDeVerQueFalta,
  textoDePasar,
  type RenglonDeDestino,
} from '../../../entities/mover/renglon-de-destino'
import { PuntoDeLaFase } from './punto-de-la-fase'

type Props = {
  destino: DestinoConVista
  // De dónde sale: la fase actual (sin color, sin fase).
  desde: { nombre: string; color: string | null }
  renglon: RenglonDeDestino
  enLinea: boolean
  // La línea viva que dice «Sin conexión…»: el botón apagado la nombra.
  idSinConexion: string
  alVer: () => void
  alMover: () => void
  releer: () => void
}

// El único botón del renglón. Sin `nombre`, su nombre accesible es lo que se lee.
function botonDe({ destino, renglon, alVer, alMover, releer }: Props) {
  switch (renglon.boton) {
    case 'mover':
      return {
        texto: textoDePasar(destino.nombre, destino.esFinal),
        nombre: undefined,
        alTocar: alMover,
      }
    case 'ver': {
      const cuantos = renglon.tipo === 'faltan' ? renglon.cuantos : 0
      return {
        texto: botonDeVerQueFalta(cuantos),
        nombre: nombreDeVerQueFalta(destino.nombre, cuantos),
        alTocar: alVer,
      }
    }
    case 'reintentar':
      return { texto: 'Reintentar', nombre: `Reintentar «${destino.nombre}»`, alTocar: releer }
  }
}

// Un destino de «Qué falta» (`docs/GLOSARIO.md` › «Renglón de destino»): de alto fijo, el paso («Embarcado → En aduana»), qué significa, si está listo o qué le falta y un
// solo botón que dice la acción. Lo demás va en su modal.
export function RenglonDeUnDestino(props: Props) {
  const { destino, desde, renglon, enLinea, idSinConexion } = props
  const boton = botonDe(props)
  const explicacion = explicacionDelDestino(destino.nombre, destino.descripcion)
  return (
    <li
      className="flex h-42 flex-col gap-1 rounded-(--radius-md) border border-(--color-line) p-3 md:h-40"
      data-destino={destino.faseId}
      data-renglon={renglon.tipo}
    >
      <h3
        className="flex min-w-0 items-center text-(length:--text-base) leading-6 text-(--color-ink)"
        title={`${desde.nombre} → ${destino.nombre}`}
      >
        <PuntoDeLaFase color={desde.color} className="mr-1.5" />
        <span className="max-w-[40%] shrink-0 truncate text-(--color-ink-soft)">
          {desde.nombre}
        </span>
        <span className="shrink-0 whitespace-pre text-(--color-ink-faint)"> → </span>
        <PuntoDeLaFase color={destino.color} className="mr-1.5" />
        <span className="truncate font-medium">{destino.nombre}</span>
      </h3>
      <p
        className="line-clamp-2 h-10 shrink-0 text-(length:--text-sm) leading-5 text-(--color-ink-soft)"
        title={explicacion}
      >
        {explicacion}
      </p>
      <p
        className={
          renglon.tipo === 'listo'
            ? 'truncate text-(length:--text-sm) leading-5 font-medium text-(--color-positivo-ink)'
            : 'truncate text-(length:--text-sm) leading-5 font-medium text-(--color-ink)'
        }
        title={renglon.texto}
        data-estado-del-destino
      >
        {renglon.texto}
      </p>
      <Button
        variant={renglon.boton === 'mover' ? 'default' : 'outline'}
        className="mt-auto min-h-11 w-full min-w-0 shrink-0 md:min-h-9"
        aria-label={boton.nombre}
        title={boton.texto}
        disabled={!enLinea}
        aria-describedby={enLinea ? undefined : idSinConexion}
        onClick={boton.alTocar}
      >
        <span className="truncate">{boton.texto}</span>
      </Button>
    </li>
  )
}

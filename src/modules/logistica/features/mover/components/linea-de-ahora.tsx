import { cn } from 'cn'
import { formatearFechaHora } from '@/shared/lib/fechas'
import { textoDeHaceCuanto } from '../../../entities/nucleo/dias-en-la-fase'
import { LineaDeEstado } from './linea-de-estado'
import { PuntoDeLaFase } from './punto-de-la-fase'

type Props = {
  fase: { nombre: string; color: string | null }
  // Cuándo entró a la fase (ISO); nulo sin fase o si no se sabe.
  desde: string | null
  idSinConexion: string
  enLinea: boolean
  actualizando: boolean
}

// «Ahora: ● Embarcado · hace 6 días», con la línea viva a su derecha: una sola línea de alto fijo. Sin red, el aviso ocupa la línea entera (la fase sigue en cada renglón).
export function LineaDeAhora({ fase, desde, idSinConexion, enLinea, actualizando }: Props) {
  const cuanto = textoDeHaceCuanto(desde)
  return (
    <div className="flex h-5 min-w-0 items-center gap-2 text-(length:--text-sm) leading-5">
      <p
        data-ahora
        className={cn(
          'flex min-w-0 flex-1 items-center text-(--color-ink-soft)',
          !enLinea && 'sr-only',
        )}
      >
        <span className="shrink-0">Ahora: </span>
        <PuntoDeLaFase color={fase.color} className="mx-1.5" />
        <span className="truncate font-medium text-(--color-ink)" title={fase.nombre}>
          {fase.nombre}
        </span>
        {desde !== null && cuanto !== null ? (
          <span className="shrink-0 whitespace-pre" title={formatearFechaHora(desde)}>
            {` · ${cuanto}`}
          </span>
        ) : null}
      </p>
      <LineaDeEstado id={idSinConexion} enLinea={enLinea} actualizando={actualizando} />
    </div>
  )
}

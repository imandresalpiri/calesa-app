import type { ReactNode } from 'react'
import { conteoCorto, type ConteoAcotado } from '../../lib/conteo'
import { FILA_CON_LUPA, TITULO_DE_BLOQUE } from './estilos'

type Props = {
  // El `id` del `h2`: lo nombra la región del bloque (`aria-labelledby`).
  id: string
  titulo: string
  // Cuánto tiene el bloque, acotado (`conteoDeLaPastilla()`); sin nada, sin pastilla.
  conteo?: ConteoAcotado | null
  // La lupa del bloque (`<LupaDelBloque>`): abierta, su campo se sobrepone a la fila del título.
  lupa?: ReactNode
  // La acción principal del bloque (un botón primario), o nada sin permiso.
  accion?: ReactNode
  // El «⋯» del bloque, si tiene.
  resto?: ReactNode
}

// La cabecera de un bloque en tarjeta: título, pastilla y lupa; a su derecha, el botón principal y el «⋯». Si no caben en la línea (el
// celular, el texto al 200 %) bajan debajo del título, sin taparlo. Mide lo mismo con botón o sin él.
export function CabeceraDeBloque({ id, titulo, conteo, lupa, accion, resto }: Props) {
  return (
    <div
      data-cabecera-de-bloque
      className="flex min-h-11 min-w-0 flex-wrap items-center gap-x-1 gap-y-2 md:min-h-8"
    >
      <div className={`${FILA_CON_LUPA} grow [&>button]:ml-auto`}>
        <h2 id={id} tabIndex={-1} className={`${TITULO_DE_BLOQUE} min-w-0 break-words`}>
          {titulo}
        </h2>
        {conteo && conteo.n > 0 ? (
          <span
            data-contador-de-bloque
            className="shrink-0 rounded-full bg-(--color-surface-3) px-1.5 text-(length:--text-xs) font-medium text-(--color-ink-soft) tabular-nums"
          >
            {conteoCorto(conteo)}
          </span>
        ) : null}
        {lupa}
      </div>
      {accion || resto ? (
        <div className="ml-auto flex max-w-full min-w-0 items-center gap-1">
          {accion}
          {/* En el celular el «⋯» entra en el relleno de la tarjeta: así «+ Seguimiento» cabe en la línea. */}
          {resto ? <div className="-mr-2 shrink-0 md:mr-0">{resto}</div> : null}
        </div>
      ) : null}
    </div>
  )
}

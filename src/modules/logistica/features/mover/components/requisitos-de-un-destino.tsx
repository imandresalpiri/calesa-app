import { CheckIcon, CircleIcon } from 'lucide-react'
import {
  detalleDeRequisito,
  etiquetaDeRequisito,
  type RequisitoVista,
} from '@/modules/flujos/client'
import { accionesADibujar } from '../../../entities/mover/acciones-a-dibujar'
import type { AccionesDeQueFalta } from '../hooks/use-acciones-de-que-falta'
import { BotonesDelRequisito } from './botones-del-requisito'

// Un requisito, en su línea: si está cumplido o falta (con texto, no sólo con color o icono), qué pide, si es obligatorio u opcional y, si falta, lo que lo destraba
// (`BotonesDelRequisito`). El alto no depende de que quede botón: resolver una falta no mueve a las demás.
function LineaDeRequisito({
  requisito: r,
  acciones,
}: {
  requisito: RequisitoVista
  acciones: AccionesDeQueFalta
}) {
  const detalle = detalleDeRequisito(r)
  const etiqueta = etiquetaDeRequisito(r)
  const Icono = r.cumplido ? CheckIcon : CircleIcon
  return (
    <li
      className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-(--color-line) py-1.5 text-(length:--text-sm) last:border-b-0"
      data-requisito={r.cumplido ? 'cumplido' : 'falta'}
    >
      <div className="min-w-0">
        <p className="flex items-start gap-1.5 break-words text-(--color-ink)">
          <span
            className={
              r.cumplido
                ? 'inline-flex shrink-0 items-center gap-1 font-medium text-(--color-positivo-ink)'
                : 'inline-flex shrink-0 items-center gap-1 font-medium text-(--color-peligro-ink)'
            }
          >
            <Icono aria-hidden className="size-4" />
            {r.cumplido ? 'Cumplido' : 'Falta'}
          </span>
          <span className="min-w-0 break-words">{etiqueta}</span>
        </p>
        <p className="flex flex-wrap gap-x-2 text-(--color-ink-faint)">
          <span>{r.bloqueante ? 'Obligatorio' : 'Opcional'}</span>
          {detalle ? <span className="text-(--color-ink-soft)">{detalle}</span> : null}
        </p>
      </div>
      {r.cumplido ? null : (
        <div className="flex max-w-44 justify-end text-right">
          <BotonesDelRequisito
            dibujar={accionesADibujar(acciones.resueltas[r.requisitoId], acciones.lugar)}
            etiqueta={etiqueta}
            requisitoId={r.requisitoId}
            hacer={acciones.hacer}
            idSinConexion={acciones.idSinConexion}
          />
        </div>
      )}
    </li>
  )
}

// Lo que la fase de destino pide, en el orden en que la base lo devuelve.
export function RequisitosDeUnDestino({
  requisitos,
  acciones,
}: {
  requisitos: readonly RequisitoVista[]
  acciones: AccionesDeQueFalta
}) {
  if (requisitos.length === 0) {
    return (
      <p className="text-(length:--text-sm) text-(--color-ink-soft)">No pide nada para entrar.</p>
    )
  }
  return (
    <ul aria-label="Lo que pide esta fase">
      {requisitos.map((r) => (
        <LineaDeRequisito key={r.requisitoId} requisito={r} acciones={acciones} />
      ))}
    </ul>
  )
}

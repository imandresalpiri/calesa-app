import { SIN_CONEXION_EN_QUE_FALTA } from '../../../entities/mover/textos'

// La línea viva de «Qué falta»: «Actualizando…» o que no hay red. Ocupa su lugar aunque no diga nada: releer no mueve lo de abajo.
export function LineaDeEstado({
  id,
  enLinea,
  actualizando,
}: {
  id: string
  enLinea: boolean
  actualizando: boolean
}) {
  return (
    <p
      id={id}
      aria-live="polite"
      className="min-h-5 text-(length:--text-sm) leading-5 text-(--color-ink-faint)"
    >
      {enLinea ? (actualizando ? 'Actualizando…' : '') : SIN_CONEXION_EN_QUE_FALTA}
    </p>
  )
}

import { SIN_CONEXION_EN_QUE_FALTA } from '../../../entities/mover/textos'

// La línea viva de «Qué falta»: «Actualizando…» o que no hay red. Está siempre, aunque no diga nada (un lector la sigue desde antes de que hable).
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
      className={
        enLinea
          ? 'shrink-0 text-(--color-ink-faint)'
          : 'min-w-0 flex-1 truncate text-(--color-ink-faint)'
      }
      title={enLinea ? undefined : SIN_CONEXION_EN_QUE_FALTA}
    >
      {enLinea ? (actualizando ? 'Actualizando…' : '') : SIN_CONEXION_EN_QUE_FALTA}
    </p>
  )
}

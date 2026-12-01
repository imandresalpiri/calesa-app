import { chipDelDueno } from '../../../entities/tarjeta-de-lead'

type Props = Parameters<typeof chipDelDueno>[0]

// Quién tiene el lead, en un chip con sus iniciales («Yo» si es quien mira). Lo que lee el lector de pantalla es el nombre («De Pablo Ríos»), no las
// letras. Sin saber de quién es, no dibuja nada.
export function ChipDelDueno(props: Props) {
  const chip = chipDelDueno(props)
  if (chip === null) {
    return null
  }
  return (
    <span
      title={chip.nombre}
      className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-(--radius-pill) bg-(--color-surface-3) px-1.5 text-(length:--text-xs) font-medium text-(--color-ink)"
    >
      <span aria-hidden>{chip.texto}</span>
      <span className="sr-only">{chip.nombre}</span>
    </span>
  )
}

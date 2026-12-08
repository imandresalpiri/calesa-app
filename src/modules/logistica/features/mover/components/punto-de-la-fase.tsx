import { cn } from 'cn'

// El color de una fase, como adorno: el nombre va siempre al lado. Sin color (sin fase), un aro.
export function PuntoDeLaFase({ color, className }: { color: string | null; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'size-3 shrink-0 rounded-full',
        color === null && 'border border-(--color-line)',
        className,
      )}
      style={color === null ? undefined : { backgroundColor: color }}
    />
  )
}

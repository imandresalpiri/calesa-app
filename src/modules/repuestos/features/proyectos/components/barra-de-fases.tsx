import { cn } from 'cn'
import { resumenDeFases, segmentosDeFases } from '../../../entities/proyectos/fila-del-listado'
import type { ItemsEnLaFase } from '../../../entities/proyectos/listado'

type Props = {
  fases: readonly ItemsEnLaFase[]
  className?: string
  // La barra es lo único que dice cómo van los repuestos (la tabla): se anuncia con su resumen. Con el resumen escrito al lado, no se repite.
  descriptiva?: boolean
}

// Una barra apilada con un tramo por fase, del color de la fase y tan ancho como sus ítems. Nunca lleva sola lo que dice: el resumen («3 en tránsito · 2 comprando») va escrito, o
// es lo que anuncia el lector. Sin ítems, sólo el carril vacío.
export function BarraDeFases({ fases, className, descriptiva = false }: Props) {
  const segmentos = segmentosDeFases(fases)
  return (
    <span
      {...(descriptiva
        ? { role: 'img', 'aria-label': resumenDeFases(fases) }
        : { 'aria-hidden': true })}
      className={cn(
        'flex h-2 w-full gap-px overflow-hidden rounded-full bg-(--color-paper-dim)',
        className,
      )}
    >
      {segmentos.map((segmento) => (
        <span
          key={segmento.clave}
          className="min-w-1 basis-0"
          style={{
            flexGrow: segmento.items,
            backgroundColor: segmento.color ?? 'var(--color-ink-faint)',
          }}
        />
      ))}
    </span>
  )
}

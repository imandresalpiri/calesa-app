import { cn } from 'cn'
import { avisoDelAp } from '../../../entities/proyectos/fila-del-listado'
import type { FilaDeProyecto } from '../../../entities/proyectos/listado'

const CLASES_DEL_TONO = {
  normal: 'text-(--color-ink-soft)',
  pronto: 'font-medium text-(--color-aviso-ink)',
  vencido: 'font-medium text-(--color-peligro-ink)',
} as const

type Props = {
  fila: Pick<FilaDeProyecto, 'apVenceEl' | 'cerradoEn'>
  ahora: Date
  zona: string
  className?: string
}

// «AP vence en 12 días»: ámbar con 30 días o menos, rojo si venció, siempre con su texto (el color no lo dice solo). Sin AP no se dibuja nada.
export function AvisoDelAp({ fila, ahora, zona, className }: Props) {
  const aviso = avisoDelAp(fila, { ahora, zona })
  if (aviso === null) {
    return null
  }
  return (
    <span data-ap={aviso.tono} className={cn(CLASES_DEL_TONO[aviso.tono], className)}>
      {aviso.texto}
    </span>
  )
}

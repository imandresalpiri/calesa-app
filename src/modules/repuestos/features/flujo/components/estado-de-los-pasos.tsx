'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { Button, buttonVariants } from '@/shared/ui/button'
import type { LecturaDeLosPasos } from '../../../entities/flujo/pasos-del-flujo'
import type { FlujoPorConfigurar } from '../../../entities/nucleo/flujo'

type Props = {
  estado: Exclude<LecturaDeLosPasos['estado'], 'listo'>
  // El flujo del proyecto: su frase y, con permiso, a dónde se configura cuando no tiene fases.
  flujo: FlujoPorConfigurar
  alReintentar: () => void
}

const CLASE = 'text-(length:--text-sm) text-(--color-ink-soft)'

// Por qué no se dibujan los pasos: el flujo de repuestos sin fases, ilegible o con más de lo que se puede mostrar. La hoja sigue debajo, sin botones del siguiente.
export function EstadoDeLosPasos({ estado, flujo, alReintentar }: Props) {
  if (estado === 'sin_fases') {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className={CLASE}>{flujo.frase} no tiene fases: los pasos aparecen cuando las tenga.</p>
        {flujo.href ? (
          <Link
            href={flujo.href as Route}
            className={buttonVariants({
              variant: 'outline',
              size: 'sm',
              className: 'min-h-11 md:min-h-9',
            })}
          >
            Configurar el flujo
          </Link>
        ) : null}
      </div>
    )
  }
  if (estado === 'ilegible') {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className={CLASE}>No pudimos leer el flujo de repuestos: los pasos no se muestran.</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 md:min-h-9"
          onClick={alReintentar}
        >
          Reintentar
        </Button>
      </div>
    )
  }
  return (
    <p className={CLASE}>
      El flujo de repuestos tiene más fases o salidas de las que se pueden mostrar: los pasos no se
      dibujan.
    </p>
  )
}

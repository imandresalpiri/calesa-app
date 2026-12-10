import { pedidoDe } from '@/shared/lib/acciones-del-aviso'
import { puedeQuitarLaFinal } from '../../../entities/final/acceso'
import type { PropsDeUnHuecoDeLaGuardada } from '../../hoja/components/huecos'
import { BotonQuitarFinal } from './boton-que-abre'

// La franja de una final, entre la cabecera y la hoja: dice por qué va en sólo lectura y, a quien puede, cómo volver a editarla (glosario: «Final bloqueada»).
export function FranjaDeLaFinal({ cotizacion, permisos }: PropsDeUnHuecoDeLaGuardada) {
  if (cotizacion.clase !== 'final') {
    return null
  }
  const puede = puedeQuitarLaFinal(cotizacion, permisos)
  return (
    <div
      data-franja-de-la-final=""
      className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-(--color-borde) bg-(--color-surface) p-3 text-(length:--text-sm) text-(--color-ink)"
    >
      <p className="min-w-0 font-medium">
        {puede
          ? 'Es la final. Para editarla, quítale la final.'
          : `Es la final: no se edita. ${pedidoDe('quitarle la final')}`}
      </p>
      {puede ? <BotonQuitarFinal /> : null}
    </div>
  )
}

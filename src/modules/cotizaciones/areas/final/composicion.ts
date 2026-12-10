// Composición del área `final` de `cotizaciones` en el servidor (4.15-4). Sale por la `composicion.ts` de la raíz.
import 'server-only'
import type { RepositorioDeFinal } from '../../entities/final/repositorio'
import { finalSupabase } from '../../infra/final/marcar'

// Marcar y quitar la final (4.25-2) y leer sus efectos. Las actions de `features/final/` lo usan; sale por la raíz sólo por el nombre.
export const repositorioDeFinal: RepositorioDeFinal = finalSupabase

export const leerEfectosDeLaFinal: RepositorioDeFinal['efectos'] = (cotizacionId, completar) =>
  repositorioDeFinal.efectos(cotizacionId, completar)

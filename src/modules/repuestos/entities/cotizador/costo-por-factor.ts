// La cifra «Costo × factor» de una línea importada (la columna que la hoja muestra entre «Costo» y «Logística»): el costo multiplicado por el
// `factor_importado` del snapshot de la cotización, a dos decimales (la mitad hacia arriba). Sólo para ver: el total de la línea no sale de acá (lo calcula
// `calcularLinea` con el factor entero) y esta cifra nunca se manda a la base. Exacta con `decimal.ts`.
import { aEscala, aTexto, potencia } from './decimal'
import type { SnapshotDelCotizador } from './snapshot'

/** `costo × factor_importado` como texto con dos decimales; nulo si no hay costo o no es un monto. */
export function costoPorFactor(
  snapshot: SnapshotDelCotizador,
  costo: string | null,
): string | null {
  if (costo === null) return null
  const monto = aEscala(costo, 2)
  const factor = aEscala(snapshot.config.factor_importado, 4)
  if (monto === null || factor === null) return null
  // A escala 6: costo (2) × factor (4); se baja a escala 2 con la mitad hacia arriba.
  const producto = monto * factor
  const base = potencia(4)
  let centavos = producto / base
  if ((producto - centavos * base) * 2n >= base) centavos += 1n
  return aTexto(centavos, 2)
}

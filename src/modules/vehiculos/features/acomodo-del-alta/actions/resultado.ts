import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import type { FalloDelAlta } from '../../../entities/alta-por-origen'

// Lo que devuelve la base al guardar una parte del alta, como resultado de una action: la versión nueva, o el error (el conflicto dice quién y
// cuándo). La parte que nombró la base no viaja: cada pantalla edita una sola.
export const comoResultado = (
  hecho: { ok: true; data: { actualizadoEn: string } } | FalloDelAlta,
): ResultadoDeAccion<{ actualizadoEn: string }> =>
  hecho.ok ? hecho : { ok: false, error: hecho.error }

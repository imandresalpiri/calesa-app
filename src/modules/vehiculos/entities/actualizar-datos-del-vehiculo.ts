// «Actualizar datos del vehículo» (docs/GLOSARIO.md) junto al botón de «Compartir la cotización»: lo que pregunta antes de consultar (gasta
// cuota) y cómo dice lo que trajo la consulta. Su nombre con la última actualización lo arma quien lo monta.

export const PREGUNTA_DE_ACTUALIZAR = '¿Actualizar ahora?'
export const SI_ACTUALIZAR = 'Sí, actualizar'
export const DATOS_ACTUALIZADOS = 'Datos del vehículo actualizados.'
export const SIN_DATOS_NUEVOS = 'La consulta no trajo datos nuevos.'

// Lo que dice el aviso tras consultar: si escribió algo o no trajo nada nuevo y, si conservó lo que la persona había editado, qué.
export function resumenDeActualizarLosDatos(
  actualizados: number,
  conservados: readonly string[],
): string {
  const base = actualizados > 0 ? DATOS_ACTUALIZADOS : SIN_DATOS_NUEVOS
  return conservados.length > 0
    ? `${base} Se conservó lo que editaste: ${conservados.join(', ')}.`
    : base
}

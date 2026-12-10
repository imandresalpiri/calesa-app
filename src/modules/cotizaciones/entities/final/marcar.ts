// Marcar final completa lo que le falta a la cotización (4.25-1): el lead o el vehículo, sólo si no los tiene. Esto dice qué viaja y qué causa trae un
// rechazo de `cotizacion_marcar_final()`; lo demás lo decide la base. Nada de React ni de Supabase.

// Lo que se completa al marcarla: el lead o el vehículo que le faltan. Uno distinto del que ya tiene, la base lo rechaza (`ya_tiene`).
export type CompletarAlMarcar = { leadId?: string; vehiculoId?: string }

// Por qué la base no la marcó, cuando falta un dato (22023, la causa en `hint`): sin el lead (`lead`), sin el vehículo o uno de otro origen (`vehiculo`),
// o uno distinto del que ya tiene (`ya_tiene`). La pantalla de completar lo usa para señalar el campo.
export type CausaDeMarcar = 'lead' | 'vehiculo' | 'ya_tiene'

const CAUSAS: readonly CausaDeMarcar[] = ['lead', 'vehiculo', 'ya_tiene']

// La causa de un rechazo de la base, o nula si no es uno de éstos (los demás traen su mensaje para la persona).
export function causaDeMarcar(error: {
  code?: string | null
  hint?: string | null
}): CausaDeMarcar | null {
  if (error.code !== '22023') {
    return null
  }
  return CAUSAS.find((causa) => causa === error.hint) ?? null
}

// Marcar final completa lo que le falta a la cotización (4.25-1): el lead o el vehículo, sólo si no los tiene. Esto dice qué viaja y qué causa trae un
// rechazo de `cotizacion_marcar_final()`; lo demás lo decide la base. Nada de React ni de Supabase.

// Lo que se completa al marcarla: el lead o el vehículo que le faltan. Uno distinto del que ya tiene, la base lo rechaza (`ya_tiene`).
export type CompletarAlMarcar = { leadId?: string; vehiculoId?: string }

// Por qué la base no la marcó, cuando es por un dato (la causa en `hint`): sin el lead o uno que ya no se puede usar (`lead`), sin el vehículo, uno de otro origen o
// que ya no se ve (`vehiculo`), o uno distinto del que ya tiene (`ya_tiene`). La pantalla de completar lo usa para señalar el campo.
export type CausaDeMarcar = 'lead' | 'vehiculo' | 'ya_tiene'

// Por código: 22023, un dato que falta o no sirve; 42501, uno elegido que quien marca no puede usar (sin `hint`, el rechazo es de la cotización entera).
const CAUSAS: Record<string, readonly CausaDeMarcar[]> = {
  '22023': ['lead', 'vehiculo', 'ya_tiene'],
  '42501': ['lead', 'vehiculo'],
}

// La causa de un rechazo de la base, o nula si no es uno de éstos (los demás traen su mensaje para la persona).
export function causaDeMarcar(error: {
  code?: string | null
  hint?: string | null
}): CausaDeMarcar | null {
  return CAUSAS[error.code ?? '']?.find((causa) => causa === error.hint) ?? null
}

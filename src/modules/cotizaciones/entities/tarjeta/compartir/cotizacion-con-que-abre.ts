// Con qué cotización abre «Compartir» de un vehículo (`docs/UX.md` › «Cotización: compartir»): la aprobada y, si no hay aprobada, la más reciente que quien mira ve
// (lo que lee «De este vehículo»: `cotizaciones_de_este_vehiculo()`, la aprobada fijada aparte y las demás de la más nueva a la más vieja). Sin ninguna, nula: abre en las
// fotos del vehículo. Puro.
type DeEsteVehiculo = {
  fijada: { id: string } | null
  filas: readonly { id: string }[]
}

export function cotizacionConQueAbre({ fijada, filas }: DeEsteVehiculo): string | null {
  return fijada?.id ?? filas[0]?.id ?? null
}

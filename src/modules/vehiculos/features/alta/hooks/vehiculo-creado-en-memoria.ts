import type { VehiculoCreado } from '../../../entities/vehiculo-creado'

// Lo que el alta sabe del vehículo que acaba de guardar, para dibujar «Vehículo creado» sin esperar al servidor: vive lo que viva la pestaña.
// Tras recargar con `?panel=vehiculo-creado&para=<id>` no está y lo trae la página (`panelesDeLaUrl()`).
const guardados = new Map<string, VehiculoCreado>()

export function recordarVehiculoCreado(vehiculo: VehiculoCreado): void {
  guardados.set(vehiculo.id, vehiculo)
}

export function vehiculoCreadoEnMemoria(id: string): VehiculoCreado | null {
  return guardados.get(id) ?? null
}

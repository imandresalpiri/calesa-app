import { fallo, type Resultado } from '@/shared/lib/errores'
import {
  leerVehiculoParaElegir,
  leerVehiculosParaElegir,
} from '../../../composicion-para-elegir.client'
import type { VehiculoParaElegir } from '../../../entities/para-elegir'

const NO_SE_LEYERON = 'No se pudieron cargar los vehículos.'

type Pedido = Parameters<typeof leerVehiculosParaElegir>[0]

// Nunca lanzan: un fallo (también el de red) es un valor.
export async function vehiculosParaElegir(
  pedido: Pedido,
): Promise<Resultado<{ filas: VehiculoParaElegir[]; hayMas: boolean }>> {
  try {
    return await leerVehiculosParaElegir(pedido)
  } catch {
    return fallo('inesperado', NO_SE_LEYERON)
  }
}

export async function vehiculoParaElegir(
  id: string,
): Promise<Resultado<VehiculoParaElegir | null>> {
  try {
    return await leerVehiculoParaElegir(id)
  } catch {
    return fallo('inesperado', NO_SE_LEYERON)
  }
}

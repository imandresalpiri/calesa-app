import { fallo, type Resultado } from '@/shared/lib/errores'
import {
  leerLeadsParaElegir,
  leerLeadsParaElegirPorIds,
} from '../../../composicion-para-elegir.client'
import type { LeadParaElegir } from '../../../entities/para-elegir'

const NO_SE_LEYERON = 'No se pudieron cargar los leads.'

type Pedido = Parameters<typeof leerLeadsParaElegir>[0]

// Nunca lanzan: un fallo (también el de red) es un valor.
export async function leadsParaElegir(
  pedido: Pedido,
): Promise<Resultado<{ filas: LeadParaElegir[]; hayMas: boolean }>> {
  try {
    return await leerLeadsParaElegir(pedido)
  } catch {
    return fallo('inesperado', NO_SE_LEYERON)
  }
}

export async function leadsParaElegirPorIds(
  ...pedido: Parameters<typeof leerLeadsParaElegirPorIds>
): Promise<Resultado<LeadParaElegir[]>> {
  try {
    return await leerLeadsParaElegirPorIds(...pedido)
  } catch {
    return fallo('inesperado', NO_SE_LEYERON)
  }
}

// Las filas de una tabla del catálogo desde el navegador, con la sesión de quien configura: se piden al montar el bloque de tabla del inspector, nunca con la
// pestaña.
import { createClient } from '@/shared/lib/supabase/browser'
import { leerFilasDeLaTabla } from './filas-de-la-tabla'

export const leerFilasDeLaTablaEnElNavegador = (tablaId: string) =>
  leerFilasDeLaTabla(createClient(), tablaId)

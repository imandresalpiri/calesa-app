// El orden de la fila de tarjetas de la ficha del lead (glosario: «Cotización destacada») y su «+N finales». Nada de React ni de Supabase.
import { rutaDelListado } from '../ruta-de-la-hoja'
import { esFinalVigente, tarjetasALaVista } from '../tarjetas-de-la-ficha'
import type { DatosDeLaTarjeta } from '../tarjetas-de-la-ficha'
import { CLAVE_DE_CLASE } from './filtros-del-listado'

// Hasta cuántas se cuentan: más, «9+».
const TOPE_DE_FINALES_DE_MAS = 9

type Ordenable = Pick<DatosDeLaTarjeta, 'id' | 'clase' | 'estado' | 'aprobada'>

// Primero las finales del lead, después las aprobadas de sus vehículos y después el resto por fecha, cada cotización una vez y hasta el tope de la fila. Las dos listas
// llegan de la más nueva a la más vieja: `destacadas` (las finales y las aprobadas, aunque sean viejas) y `recientes` (las últimas).
export function filasDeLaFichaDelLead<F extends Ordenable>(
  destacadas: readonly F[],
  recientes: readonly F[],
  hayOtraPagina: boolean,
): { filas: F[]; hayMas: boolean } {
  const aprobadas = destacadas.filter((fila) => fila.aprobada && !esFinalVigente(fila))
  return tarjetasALaVista(
    [...destacadas.filter(esFinalVigente), ...aprobadas, ...recientes],
    hayOtraPagina,
  )
}

// «+N finales», bajo la ranura: las del lead que no son la de la ranura. Nulo si no hay otra. `finales` es lo leído (acotado), nunca un total.
export function finalesDeMas(
  finales: number,
  leadId: string,
): { texto: string; ruta: string } | null {
  const demas = finales - 1
  if (demas <= 0) {
    return null
  }
  const cuantas =
    demas > TOPE_DE_FINALES_DE_MAS ? `${String(TOPE_DE_FINALES_DE_MAS)}+` : `+${String(demas)}`
  return {
    texto: `${cuantas} ${demas === 1 ? 'final' : 'finales'}`,
    ruta: `${rutaDelListado({ lead: leadId })}&${CLAVE_DE_CLASE}=final`,
  }
}

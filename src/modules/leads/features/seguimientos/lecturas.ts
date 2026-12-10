import 'server-only'
import type { ConteoAcotado } from '@/shared/lib/conteo'
import { ok, type Resultado } from '@/shared/lib/errores'
import {
  leerConteoDeSeguimientos,
  leerRecordatoriosDelLead,
  leerSeguimientos,
  leerTiposDeSeguimiento,
} from '../../composicion'
import type { TipoDeSeguimiento } from '../../entities/alta'
import {
  PRIMEROS_DE_RECORDATORIOS,
  PRIMEROS_DE_SEGUIMIENTOS,
} from '../../entities/bloques-de-la-ficha'
import type { PaginaDeRecordatorios } from '../../entities/pagina-de-recordatorios'
import type { PaginaDeSeguimientos } from '../../entities/seguimiento'

export type ResumenDeSeguimientos = {
  // Los últimos que quien mira ve (la RLS decide), con `hayMas`.
  seguimientos: PaginaDeSeguimientos
  // Cuántos ve, acotado (la pastilla del título).
  conteo: ConteoAcotado
  // Sus pendientes más próximos, con `hayMas` y si tiene completados.
  recordatorios: PaginaDeRecordatorios
  // Los activos: lo que ofrece el redactor.
  tipos: TipoDeSeguimiento[]
}

// El bloque «Seguimiento» de la ficha: los últimos seguimientos, cuántos hay (la pastilla del título), el recordatorio pendiente más próximo
// y los tipos activos, en paralelo y con un tope cada uno. Lo demás lo lee «Ver todos» desde el navegador, por páginas.
export async function leerResumenDeSeguimientos(
  leadId: string,
): Promise<Resultado<ResumenDeSeguimientos>> {
  const [seguimientos, conteo, recordatorios, tipos] = await Promise.all([
    leerSeguimientos({ leadId, antes: null, tamano: PRIMEROS_DE_SEGUIMIENTOS }),
    leerConteoDeSeguimientos(leadId),
    leerRecordatoriosDelLead({ leadId, tamano: PRIMEROS_DE_RECORDATORIOS }),
    leerTiposDeSeguimiento(),
  ])
  if (!seguimientos.ok) {
    return seguimientos
  }
  if (!conteo.ok) {
    return conteo
  }
  if (!recordatorios.ok) {
    return recordatorios
  }
  if (!tipos.ok) {
    return tipos
  }
  return ok({
    seguimientos: seguimientos.data,
    conteo: conteo.data,
    recordatorios: recordatorios.data,
    tipos: tipos.data,
  })
}

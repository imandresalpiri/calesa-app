import 'server-only'
import { conteoDeLaPastilla, TOPE_DE_LA_PASTILLA, type ConteoAcotado } from '@/shared/lib/conteo'
import { ok, type Resultado } from '@/shared/lib/errores'
import {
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

// El bloque «Seguimiento» de la ficha: los últimos seguimientos, el recordatorio pendiente más próximo y los tipos
// activos, en paralelo y con un tope cada uno. De seguimientos se leen hasta `TOPE_DE_LA_PASTILLA` (la pastilla del título, una sola
// lectura) y al navegador van los primeros `PRIMEROS_DE_SEGUIMIENTOS`. Lo demás lo lee «Ver todos», por páginas.
export async function leerResumenDeSeguimientos(
  leadId: string,
): Promise<Resultado<ResumenDeSeguimientos>> {
  const [seguimientos, recordatorios, tipos] = await Promise.all([
    leerSeguimientos({ leadId, antes: null, tamano: TOPE_DE_LA_PASTILLA }),
    leerRecordatoriosDelLead({ leadId, tamano: PRIMEROS_DE_RECORDATORIOS }),
    leerTiposDeSeguimiento(),
  ])
  if (!seguimientos.ok) {
    return seguimientos
  }
  if (!recordatorios.ok) {
    return recordatorios
  }
  if (!tipos.ok) {
    return tipos
  }
  const leidos = seguimientos.data.seguimientos
  return ok({
    seguimientos: {
      ...seguimientos.data,
      seguimientos: leidos.slice(0, PRIMEROS_DE_SEGUIMIENTOS),
      hayMas: seguimientos.data.hayMas || leidos.length > PRIMEROS_DE_SEGUIMIENTOS,
    },
    conteo: conteoDeLaPastilla(leidos.length, seguimientos.data.hayMas),
    recordatorios: recordatorios.data,
    tipos: tipos.data,
  })
}

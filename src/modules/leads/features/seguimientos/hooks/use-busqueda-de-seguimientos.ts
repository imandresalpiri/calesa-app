'use client'

import { ok, type Resultado } from '@/shared/lib/errores'
import { useLecturaDeLaBusqueda } from '@/shared/ui/ficha-en-bloques/use-lectura-de-la-busqueda'
import { leerMasSeguimientos, leerPaginaDeRecordatorios } from '../../../composicion.client'
import {
  PRIMEROS_DE_RECORDATORIOS,
  PRIMEROS_DE_SEGUIMIENTOS,
} from '../../../entities/bloques-de-la-ficha'
import type { PaginaDeRecordatorios } from '../../../entities/pagina-de-recordatorios'
import type { PaginaDeSeguimientos } from '../../../entities/seguimiento'
import { useSeguimientos } from './use-seguimientos'

type Encontrado = { seguimientos: PaginaDeSeguimientos; recordatorios: PaginaDeRecordatorios }

// Qué se dibuja en lugar de la línea de tiempo: nada (la lista de lo encontrado), el esqueleto (la primera lectura), el fallo, el vacío
// por búsqueda («Nada con «…»»: ni un seguimiento ni un recordatorio) o nada en absoluto (sólo coincidió tu recordatorio).
export type VistaDeLaBusqueda = 'lista' | 'esqueleto' | 'fallo' | 'vacio' | 'sin_seguimientos'

// Lo mismo que lee el servidor para el bloque (los últimos `PRIMEROS_DE_SEGUIMIENTOS` y tu pendiente más próximo), con el término: dos
// lecturas en paralelo, cada una por su índice del lead.
async function leerLoBuscado(leadId: string, texto: string): Promise<Resultado<Encontrado>> {
  const [seguimientos, recordatorios] = await Promise.all([
    leerMasSeguimientos({ leadId, antes: null, tamano: PRIMEROS_DE_SEGUIMIENTOS, texto }),
    leerPaginaDeRecordatorios({
      leadId,
      completados: false,
      desde: null,
      tamano: PRIMEROS_DE_RECORDATORIOS,
      texto,
    }),
  ])
  if (!seguimientos.ok) {
    return seguimientos
  }
  if (!recordatorios.ok) {
    return recordatorios
  }
  return ok({ seguimientos: seguimientos.data, recordatorios: recordatorios.data })
}

// Lo que identifica lo que mandó el servidor: si cambia (se volvió a leer la ficha tras un cambio), se vuelve a buscar.
const versionDe = (seguimientos: PaginaDeSeguimientos, recordatorios: PaginaDeRecordatorios) =>
  [...seguimientos.seguimientos, ...recordatorios.recordatorios]
    .map((uno) => `${uno.id}:${uno.actualizadoEn}`)
    .join(',')

function vistaDe(
  estado: ReturnType<typeof useLecturaDeLaBusqueda>['estado'],
  encontrado: Encontrado | null,
): VistaDeLaBusqueda {
  if (estado === 'error') {
    return 'fallo'
  }
  if (encontrado === null) {
    return 'esqueleto'
  }
  if (encontrado.seguimientos.seguimientos.length > 0) {
    return 'lista'
  }
  return encontrado.recordatorios.recordatorios.length > 0 ? 'sin_seguimientos' : 'vacio'
}

type Args = {
  leadId: string
  // El término de la URL (`useBusquedaDelBloque`); nulo: no se busca.
  termino: string | null
  // Lo que mandó el servidor para el bloque: sus permisos se conservan mientras llega lo buscado.
  seguimientos: PaginaDeSeguimientos
  recordatorios: PaginaDeRecordatorios
}

// La búsqueda del bloque «Seguimiento» (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): lee en la base con el término y entrega lo
// encontrado con la misma forma que la lectura de siempre, para que el bloque lo dibuje con sus mismos componentes. Lo encontrado vive en
// su propia `useSeguimientos` (con el término: «Recargar» y buscar el de la URL piden sólo lo que coincide).
export function useBusquedaDeSeguimientos({ leadId, termino, seguimientos, recordatorios }: Args) {
  const lectura = useLecturaDeLaBusqueda(
    termino,
    (texto) => leerLoBuscado(leadId, texto),
    versionDe(seguimientos, recordatorios),
  )
  const encontrado = lectura.estado === 'error' ? null : lectura.datos
  const encontrados = useSeguimientos(
    leadId,
    encontrado?.seguimientos ?? { ...seguimientos, seguimientos: [], hayMas: false },
    termino,
  )
  return {
    estado: lectura.estado,
    reintentar: lectura.reintentar,
    vista: vistaDe(lectura.estado, lectura.datos),
    seguimientos: encontrados,
    recordatorios: encontrado?.recordatorios ?? {
      ...recordatorios,
      recordatorios: [],
      hayMas: false,
    },
  }
}

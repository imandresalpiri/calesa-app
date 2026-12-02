'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { CLAVE_DE_CURSOR, CLAVE_DE_PANEL } from '@/shared/lib/filtros'
import { CLAVE_DE_RESUMEN_DE_COTIZACION } from '../../../entities/listado/resumen-del-listado'
import {
  CLAVE_DE_LEAD,
  CLAVE_DE_ORIGEN,
  CLAVE_DE_VEHICULO,
} from '../../../entities/ruta-de-la-hoja'

// La URL del listado sin el vehículo, el lead ni el cursor, y con lo demás (Clase, Origen…): «Ver todas».
export function useRutaDeTodas(): string {
  const ruta = usePathname()
  const parametros = new URLSearchParams(useSearchParams())
  parametros.delete(CLAVE_DE_VEHICULO)
  parametros.delete(CLAVE_DE_LEAD)
  parametros.delete(CLAVE_DE_CURSOR)
  const consulta = parametros.toString()
  return consulta === '' ? ruta : `${ruta}?${consulta}`
}

// La URL del listado con otro origen (o sin él: «Todos») y lo demás igual, sin el cursor, la página abierta ni el resumen: las pestañas de origen y «Ver todos los orígenes».
export function rutaConOrigen(
  ruta: string,
  actuales: URLSearchParams,
  origen: string | null,
): string {
  const parametros = new URLSearchParams(actuales)
  for (const clave of [CLAVE_DE_CURSOR, CLAVE_DE_PANEL, CLAVE_DE_RESUMEN_DE_COTIZACION]) {
    parametros.delete(clave)
  }
  if (origen === null) {
    parametros.delete(CLAVE_DE_ORIGEN)
  } else {
    parametros.set(CLAVE_DE_ORIGEN, origen)
  }
  const consulta = parametros.toString()
  return consulta === '' ? ruta : `${ruta}?${consulta}`
}

export function EnlaceVerTodosLosOrigenes() {
  return (
    <Link
      href={rutaConOrigen(usePathname(), new URLSearchParams(useSearchParams()), null) as Route}
      className="underline hover:text-(--color-ink)"
    >
      Ver todos los orígenes
    </Link>
  )
}

export function EnlaceVerTodas() {
  return (
    <Link href={useRutaDeTodas() as Route} className="underline hover:text-(--color-ink)">
      Ver todas
    </Link>
  )
}

// Arriba de la lista de un vehículo o un cliente (`?vehiculo=`, `?lead=`): de quién son estas cotizaciones. El texto es uno solo (`textoDelAviso()`), antes del enlace.
export function AvisoDeLoFiltrado({ texto }: { texto: string }) {
  return (
    <p role="status" className="text-(length:--text-sm) text-(--color-ink-soft)">
      {texto} <EnlaceVerTodas />
    </p>
  )
}

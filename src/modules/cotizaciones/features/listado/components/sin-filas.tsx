'use client'

import { useSearchParams } from 'next/navigation'
import type { ReactNode } from 'react'
import { CLAVE_DE_CURSOR, cumpleElMinimo } from '@/shared/lib/filtros'
import { EstadoPaginaSinFilas, EstadoSinResultados, EstadoVacio } from '@/shared/ui/estados'
import { useFiltrosDelListado } from '@/shared/ui/filtros'
import { minimoDelListado, queBuscaElListado } from '../../../entities/listado/filtros-del-listado'
import { CLAVE_DE_LEAD } from '../../../entities/ruta-de-la-hoja'
import { EnlaceVerTodas, EnlaceVerTodosLosOrigenes } from './aviso-de-lo-filtrado'

type Props = {
  // «Nueva cotización», si la persona puede cotizar en algún origen: llena el vacío de primera vez.
  accionDeVacio?: ReactNode
  // Con `?vehiculo=` o `?lead=`: el vacío sin otros filtros habla de ese vehículo o cliente (`textoDelVacio()`); sin ellos, null.
  vacioDeLoFiltrado: string | null
  // El nombre del origen elegido en las pestañas (null = «Todos»).
  origen: string | null
  // Los filtros ordenan: no quitan nada, así que el vacío no es suyo.
  ordena: boolean
}

// Nada coincide. Con una búsqueda puesta (que alcanza el mínimo), «Limpiar búsqueda» la quita y deja los filtros (los chips los quitan); sin ella, «Limpiar filtros».
function SinResultados() {
  const filtros = useFiltrosDelListado()
  const texto = filtros.valores.busqueda.trim()
  const lead = useSearchParams().get(CLAVE_DE_LEAD)
  if (!cumpleElMinimo(texto, minimoDelListado(lead))) {
    return <EstadoSinResultados alLimpiar={filtros.limpiar} />
  }
  return (
    <EstadoSinResultados
      alLimpiar={() => {
        filtros.buscar('')
      }}
      etiquetaDeLimpiar="Limpiar búsqueda"
      descripcion={`Ninguna cotización coincide con «${texto}». Busca por ${queBuscaElListado(lead)}.`}
    />
  )
}

// La lista sin nada que dibujar, en tabla, tarjetas o agrupada: vacío por filtro (con «Limpiar»), una página que se quedó sin filas, el de un vehículo o un cliente,
// o el de primera vez. Si los filtros ordenan, sólo la búsqueda puede haberla vaciado.
export function SinFilas({ accionDeVacio, vacioDeLoFiltrado, origen, ordena }: Props) {
  const filtros = useFiltrosDelListado()
  const parametros = useSearchParams()
  const hayCursor = parametros.has(CLAVE_DE_CURSOR)
  const busca = cumpleElMinimo(
    filtros.valores.busqueda.trim(),
    minimoDelListado(parametros.get(CLAVE_DE_LEAD)),
  )
  if (ordena ? busca : filtros.hayFiltros) {
    return <SinResultados />
  }
  if (hayCursor) {
    return <EstadoPaginaSinFilas />
  }
  if (vacioDeLoFiltrado !== null) {
    return <EstadoVacio titulo={vacioDeLoFiltrado} accion={<EnlaceVerTodas />} />
  }
  if (origen !== null) {
    return (
      <EstadoVacio
        titulo={`Sin cotizaciones en ${origen} que puedas ver.`}
        accion={<EnlaceVerTodosLosOrigenes />}
      />
    )
  }
  return (
    <EstadoVacio
      titulo="Todavía no hay cotizaciones que puedas ver."
      descripcion="Las que se guarden desde la hoja de cotizar van a aparecer acá."
      accion={accionDeVacio}
    />
  )
}

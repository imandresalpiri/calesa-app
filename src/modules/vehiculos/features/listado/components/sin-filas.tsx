'use client'

import { useSearchParams } from 'next/navigation'
import type { ReactNode } from 'react'
import { frasePorVacio, type OrigenResumen } from '@/modules/origenes/client'
import { CLAVE_DE_CURSOR } from '@/shared/lib/filtros'
import { EstadoPaginaSinFilas, EstadoSinResultados, EstadoVacio } from '@/shared/ui/estados'
import { useFiltrosDelListado } from '@/shared/ui/filtros'

type Props = {
  origen: OrigenResumen
  // «Nuevo», si la persona puede dar de alta acá: llena el vacío de primera vez.
  accionDeVacio?: ReactNode
  // Los filtros ordenan: no quitan nada, así que el vacío no es suyo.
  ordena: boolean
}

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

// Nada coincide: «Limpiar» quita los filtros y la búsqueda. Si los filtros ordenan, lo que quitó es la búsqueda: «Limpiar búsqueda» los deja.
function SinResultados({ ordena }: { ordena: boolean }) {
  const filtros = useFiltrosDelListado()
  if (!ordena) {
    return <EstadoSinResultados alLimpiar={filtros.limpiar} />
  }
  return (
    <EstadoSinResultados
      alLimpiar={() => {
        filtros.buscar('')
      }}
      etiquetaDeLimpiar="Limpiar búsqueda"
      descripcion={`Ningún vehículo coincide con «${filtros.valores.busqueda.trim()}». Busca por título, VIN o lote.`}
    />
  )
}

// La página sin filas: vacío por filtro (con «Limpiar»), una página que se quedó sin filas o el vacío de primera vez (con la frase del origen). Si los filtros
// ordenan, sólo la búsqueda puede haberla vaciado.
export function SinFilas({ origen, accionDeVacio, ordena }: Props) {
  const filtros = useFiltrosDelListado()
  const hayCursor = useSearchParams().has(CLAVE_DE_CURSOR)
  if (ordena ? filtros.valores.busqueda.trim() !== '' : filtros.hayFiltros) {
    return <SinResultados ordena={ordena} />
  }
  if (hayCursor) {
    return <EstadoPaginaSinFilas />
  }
  return (
    <EstadoVacio
      titulo={mayuscula(frasePorVacio(origen))}
      descripcion={
        origen.activo
          ? 'Lo que se dé de alta en este origen va a aparecer acá.'
          : 'Este origen está desactivado: no recibe registros nuevos.'
      }
      accion={accionDeVacio}
    />
  )
}

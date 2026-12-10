'use client'

import type { ReactNode } from 'react'
import { EstadoError } from '../estados/estado-error'
import { SinCoincidencias } from './sin-coincidencias'
import type { EstadoDeLaBusqueda } from './use-lectura-de-la-busqueda'

type Props<T> = {
  lectura: { estado: EstadoDeLaBusqueda; datos: T | null; reintentar: () => void }
  termino: string
  // Lo leído no trae nada: el vacío por búsqueda.
  vacio: (datos: T) => boolean
  // La primera lectura (todavía nada que mostrar): el esqueleto del bloque.
  esqueleto: ReactNode
  alLimpiar: () => void
  children: (datos: T) => ReactNode
}

// Los estados de una búsqueda en un bloque, iguales en todos: la primera lectura con el esqueleto del bloque; después, lo anterior atenuado
// mientras lee (`aria-busy`: no salta); un fallo, «No se pudo buscar» con «Reintentar» (el término queda); nada, «Nada con «término»» con
// «Limpiar búsqueda»; y lo encontrado, con la presentación de siempre del bloque.
export function ResultadoDeLaBusqueda<T>({
  lectura,
  termino,
  vacio,
  esqueleto,
  alLimpiar,
  children,
}: Props<T>) {
  const { estado, datos } = lectura
  if (estado === 'error') {
    return (
      <EstadoError
        compacto
        titulo="No se pudo buscar"
        descripcion="Puede ser la conexión. Lo escrito queda."
        alReintentar={lectura.reintentar}
      />
    )
  }
  if (datos === null) {
    return esqueleto
  }
  const leyendo = estado === 'leyendo'
  return (
    <div
      aria-busy={leyendo}
      data-busqueda-del-bloque={termino}
      className={`grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 ${leyendo ? 'opacity-60' : ''}`}
    >
      {vacio(datos) ? (
        <SinCoincidencias termino={termino} alLimpiar={alLimpiar} />
      ) : (
        children(datos)
      )}
    </div>
  )
}

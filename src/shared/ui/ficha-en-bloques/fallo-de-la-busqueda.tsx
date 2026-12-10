'use client'

import { EstadoError } from '../estados/estado-error'

// Una búsqueda en un bloque que no pudo leer (sin red, un error): «No se pudo buscar» con «Reintentar»; lo escrito queda en el campo.
export function FalloDeLaBusqueda({ alReintentar }: { alReintentar: () => void }) {
  return (
    <EstadoError
      compacto
      titulo="No se pudo buscar"
      descripcion="Puede ser la conexión. Lo escrito queda."
      alReintentar={alReintentar}
    />
  )
}

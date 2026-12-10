'use client'

import { useBusquedaDelBloque } from '@/shared/ui/ficha-en-bloques/use-busqueda-del-bloque'
import { CLAVE_DE_BUSQUEDA_DE_TODOS } from '../../../entities/bloques-de-la-ficha'
import { CampoDeTodos } from './campo-de-todos'
import { TodosLosSeguimientosDiferido } from './diferidos'

type Props = {
  leadId: string
  // Falso mientras el drawer se cierra: lo escrito a medias no deja un `?q=` suelto en la ficha.
  abierto: boolean
  alCambiar: () => void
}

// Lo de adentro de «Ver todos los seguimientos»: el campo fijo (`?q=`, que llega con el término del bloque) y, debajo, la línea de tiempo con
// lo que coincide. El campo no espera al código de la lista: se dibuja con el drawer. Se monta con el drawer abierto y se desmonta al
// cerrarse: lo escrito no sobrevive a cerrarlo (cerrar ya quitó el término de la URL).
export function TodosConBusqueda({ leadId, abierto, alCambiar }: Props) {
  const busqueda = useBusquedaDelBloque(CLAVE_DE_BUSQUEDA_DE_TODOS, abierto)
  const { termino, limpiar } = busqueda
  return (
    <>
      <CampoDeTodos busqueda={busqueda} />
      <TodosLosSeguimientosDiferido
        leadId={leadId}
        texto={termino}
        alCambiar={alCambiar}
        alLimpiar={limpiar}
      />
    </>
  )
}

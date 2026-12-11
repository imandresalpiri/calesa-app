'use client'

import { parseAsString, useQueryStates } from 'nuqs'
import { useState, type ReactNode } from 'react'
import { CLAVE_DE_PANEL } from '@/shared/lib/filtros'
import { Drawer } from '@/shared/ui/drawer'
import { PANEL_AGREGAR_VEHICULOS } from '../../../entities/aduana/paneles'
import { ContextoDelTitulo } from './titulo-del-panel'

type Props = {
  // El `?declaracion=` de la página (la pone `src/app`: una constante importada de un archivo `'use client'` llega como referencia).
  clave: string
  children: ReactNode
}

// El panel de una declaración sobre la lista. Es el marco: lo de adentro (`<ResumenDeLaDeclaracion>`, que se lee en el servidor) llega de la página como hijo y le pone el
// título. Cerrar quita `?declaracion=` y `?panel=` y vuelve a pedir la página al servidor (`shallow: false`). En «Agregar vehículos» el cuerpo no se desplaza: lo hace su
// lista, con el buscador y el pie fijos; con algo elegido, cerrar pregunta.
export function DrawerDeLaDeclaracion({ clave, children }: Props) {
  const [valores, escribir] = useQueryStates(
    { [clave]: parseAsString, [CLAVE_DE_PANEL]: parseAsString },
    { shallow: false },
  )
  const [titulo, setTitulo] = useState<string | null>(null)
  return (
    <Drawer
      abierto={valores[clave] != null}
      alCerrar={() => {
        void escribir({ [clave]: null, [CLAVE_DE_PANEL]: null })
      }}
      titulo={titulo ?? 'Declaración'}
      ancho="amplio"
      desplazamiento={valores[CLAVE_DE_PANEL] === PANEL_AGREGAR_VEHICULOS ? 'propio' : 'cuerpo'}
    >
      <ContextoDelTitulo value={setTitulo}>{children}</ContextoDelTitulo>
    </Drawer>
  )
}

'use client'

import { useEffect, useRef } from 'react'
import { Drawer } from '@/shared/ui/drawer'
import { focoDeQuienAbrio } from '@/shared/ui/foco-de-quien-abre'
import { FormularioDeProyecto, type PropsDelFormularioDeProyecto } from './formulario-de-proyecto'

// Cada apertura empieza de cero: un id de intento nuevo y los campos vacíos.
type Props = PropsDelFormularioDeProyecto & { apertura: number }

// El formulario «Nuevo proyecto» (`?panel=nuevo-proyecto`): de un vehículo o externo según la pestaña de origen desde la que se abre, con su cliente. Se queda montado (cerrado) y cada apertura remonta el formulario con su
// `key`: id de intento nuevo y campos vacíos. Las listas para elegir, el lead del vehículo y «Nuevo lead» los arma `src/app` y llegan como funciones. Rumbo al alta el drawer se
// esconde sin devolver el foco (el alta lo toma) y, al volver, el borrador repone lo escrito. El contrato de cierre con algo escrito es de `<Drawer>` y `useCambiosSinGuardar`.
export function DrawerDeNuevoProyecto({ apertura, alNuevoLead, ...resto }: Props) {
  // Fuera del formulario: se desmonta al esconderse y esto tiene que durar hasta que el drawer termina de cerrarse.
  const haciaElAlta = useRef(false)
  useEffect(() => {
    if (resto.abierto) {
      haciaElAlta.current = false
    }
  }, [resto.abierto])
  const nuevoLead =
    alNuevoLead === null
      ? null
      : () => {
          haciaElAlta.current = true
          alNuevoLead()
        }
  return (
    <Drawer
      abierto={resto.abierto}
      alCerrar={resto.alCerrar}
      titulo="Nuevo proyecto"
      descripcion="Un proyecto junta los repuestos de un vehículo o de un cliente externo."
      ancho="amplio"
      focoAlCerrar={() => (haciaElAlta.current ? false : focoDeQuienAbrio())}
    >
      <FormularioDeProyecto key={apertura} alNuevoLead={nuevoLead} {...resto} />
    </Drawer>
  )
}

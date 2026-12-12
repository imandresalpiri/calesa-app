'use client'

import { useRef, useState } from 'react'
import { MasAcciones, type AccionDeMenu } from '@/shared/ui/lista'
import { useCierreDeProyecto } from '../hooks/use-cierre-de-proyecto'
import { useEliminarProyecto } from '../hooks/use-eliminar-proyecto'
import { ModalDeVencimientoAp } from './modal-de-vencimiento-ap'

type Props = {
  id: string
  numero: number
  actualizadoEn: string
  cerrado: boolean
  // La hoja no tiene ítems vivos: sólo así se ofrece eliminar el proyecto.
  sinItems: boolean
  // El día del AP y la versión con la que se leyó.
  apVenceEl: string | null
  apActualizadoEn: string
}

// El «⋯» de la cabecera de un proyecto (sólo con `repuestos.editar`: sin él la cabecera no lo dibuja): «Vencimiento AP…» (abre su modal; no con el proyecto cerrado),
// «Cerrar proyecto» o «Reabrir proyecto» (de una vez, con «Deshacer») y, sin ítems, «Eliminar proyecto» (también reversible). Apagadas mientras corre un envío.
export function AccionesDelProyecto({
  id,
  numero,
  actualizadoEn,
  cerrado,
  sinItems,
  apVenceEl,
  apActualizadoEn,
}: Props) {
  const { cerrar, reabrir, enCurso: cerrando } = useCierreDeProyecto({ id, numero, actualizadoEn })
  const { eliminar, enCurso: eliminando } = useEliminarProyecto({ id, numero, actualizadoEn })
  const boton = useRef<HTMLButtonElement>(null)
  const [apertura, setApertura] = useState<{ n: number; abierto: boolean }>({
    n: 0,
    abierto: false,
  })
  const enCurso = cerrando || eliminando

  const acciones: AccionDeMenu[] = [
    ...(cerrado
      ? []
      : ([
          {
            tipo: 'accion',
            clave: 'ap',
            etiqueta: 'Vencimiento AP…',
            despuesDeCerrar: true,
            alElegir: () => {
              setApertura(({ n }) => ({ n: n + 1, abierto: true }))
            },
          },
          { tipo: 'separador', clave: 'despues-del-ap' },
        ] satisfies AccionDeMenu[])),
    {
      tipo: 'accion',
      clave: 'cierre',
      etiqueta: cerrado ? 'Reabrir proyecto' : 'Cerrar proyecto',
      deshabilitada: enCurso,
      alElegir: () => {
        void (cerrado ? reabrir() : cerrar())
      },
    },
    ...(sinItems
      ? ([
          {
            tipo: 'accion',
            clave: 'eliminar',
            etiqueta: 'Eliminar proyecto',
            destructiva: true,
            deshabilitada: enCurso,
            alElegir: () => {
              void eliminar()
            },
          },
        ] satisfies AccionDeMenu[])
      : []),
  ]

  return (
    <MasAcciones
      nombre={`Proyecto #${String(numero)}`}
      acciones={acciones}
      botonRef={boton}
      conBorde
    >
      {cerrado ? null : (
        <ModalDeVencimientoAp
          key={apertura.n}
          abierto={apertura.abierto}
          alCerrar={() => {
            setApertura((antes) => ({ ...antes, abierto: false }))
          }}
          proyectoId={id}
          apVenceEl={apVenceEl}
          actualizadoEn={apActualizadoEn}
          boton={boton}
        />
      )}
    </MasAcciones>
  )
}

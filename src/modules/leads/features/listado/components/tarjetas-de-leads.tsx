'use client'

import { Fragment } from 'react'
import { SeparadorEnLista } from '@/shared/ui/filtros'
import type { FilaDeLead } from '../../../entities/listado'
import { TarjetaDeLead } from './tarjeta-de-lead'
import type { DatosDeLaLista, ParaMarcar } from './tipos'
import { useContextoDeUltimoContacto, type DatosDeUltimoContacto } from './ultimo-contacto'

type Props = DatosDeLaLista & {
  leads: readonly FilaDeLead[]
  marcar: ParaMarcar
  ultimoContacto: DatosDeUltimoContacto
  // Quien mira: «Yo» en el chip del dueño de cada tarjeta.
  usuarioId: string
}

// Los leads en tarjetas (el celular, o escritorio si se eligió «Tarjetas»), con el patrón de lista (`@/shared/ui/lista`): una tarjeta ancha por lead
// (`<TarjetaDeLead>`), una por renglón y todas del mismo alto. La columna y cada tarjeta miden lo que la pantalla (`minmax(0, 1fr)` y `min-w-0`): sin eso
// la columna `auto` toma el ancho mínimo de la tarjeta y, con el texto al 200 %, un nombre que no se parte ensancha la página y deja el «⋯» fuera de la
// vista. Los datos «en la tabla» y el próximo recordatorio se quedan en la tabla: la tarjeta cuenta otra cosa. Si los filtros ordenan, una línea separa a los que no cumplen.
export function TarjetasDeLeads(props: Props) {
  const { leads, marcar, ultimoContacto, usuarioId, orden = null, ...datos } = props
  const contexto = useContextoDeUltimoContacto(ultimoContacto)
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
      {leads.map((lead, indice) => (
        <Fragment key={lead.id}>
          {orden?.cumplen === indice ? <SeparadorEnLista /> : null}
          <TarjetaDeLead
            {...datos}
            lead={lead}
            marcar={marcar}
            contexto={contexto}
            usuarioId={usuarioId}
          />
        </Fragment>
      ))}
    </ul>
  )
}

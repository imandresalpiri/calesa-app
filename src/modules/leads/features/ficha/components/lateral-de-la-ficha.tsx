'use client'

import type { ReactNode } from 'react'
import { BloqueDeFicha } from '@/shared/ui/ficha-en-bloques'
import { duenoDe, type AccionesDeCartera, type PersonaDeCartera } from '../../../entities/cartera'
import type { TipoDeLeadEnCatalogo } from '../../../entities/catalogos'
import type { CampoDeLead } from '../../../entities/campo'
import { edicionDelMenu } from '../../../entities/acciones-de-lead'
import { ANCLA_DEL_PORTAL } from '../../../entities/bloques-de-la-ficha'
import type { LeadDeFicha } from '../../../entities/ficha'
import { BloqueDeCartera } from '../../cartera/components/bloque-de-cartera'
import { useCartera } from '../../cartera/hooks/use-cartera'
import { DatosClaveDelLead } from './datos-clave-del-lead'

type Props = {
  ficha: LeadDeFicha
  campos: readonly CampoDeLead[]
  origen: { nombre: string; activo: boolean; icono: string | null } | null
  tipo: TipoDeLeadEnCatalogo | null
  // Las marcas de quien mira: las arma la ficha.
  marcas: ReactNode
  // Con la cartera: `leads.editar` («Editar» en «Ver más») y `leads.telefonos_extra.editar` (sin el otro, «Editar teléfonos»).
  puedeEditar: boolean
  puedeEditarExtras: boolean
  // Como la leyó la página; la que se mueve vive acá (`useCartera`): el dueño de «Información del lead» y «Quién lo tiene» leen la misma.
  cartera: readonly PersonaDeCartera[]
  accionesDeCartera: AccionesDeCartera
  // «Acceso al portal» (la cartera y `leads.portal.gestionar`; lo compone la página detrás de su `<Suspense>`), o nulo.
  portal: ReactNode
}

// La columna de los datos de la ficha (a la derecha en escritorio), una tarjeta en orden: las marcas de quien mira, los datos
// clave con el ⓘ y «Ver más», «Quién lo tiene» y, para quien lo gestiona, «Acceso al portal» (a la vista en escritorio; en el celular, antes que
// los bloques).
export function LateralDeLaFicha({
  ficha,
  campos,
  origen,
  tipo,
  marcas,
  puedeEditar,
  puedeEditarExtras,
  cartera: carteraInicial,
  accionesDeCartera,
  portal,
}: Props) {
  const cartera = useCartera(ficha.id, carteraInicial)
  return (
    <>
      {marcas}
      <DatosClaveDelLead
        {...{ ficha, campos, origen, tipo }}
        edicion={edicionDelMenu({ editar: puedeEditar, telefonos: puedeEditarExtras })}
        dueno={duenoDe(cartera.cartera)}
      />
      <BloqueDeCartera
        lead={{
          id: ficha.id,
          nombre: ficha.nombre,
          numeros: ficha.numeros,
          vehiculosVinculados: ficha.vehiculosVinculados,
          vePortal: portal !== null,
        }}
        cartera={cartera}
        acciones={accionesDeCartera}
      />
      {portal ? (
        <BloqueDeFicha ancla={ANCLA_DEL_PORTAL} titulo="Acceso al portal" lado="lateral">
          {portal}
        </BloqueDeFicha>
      ) : null}
    </>
  )
}

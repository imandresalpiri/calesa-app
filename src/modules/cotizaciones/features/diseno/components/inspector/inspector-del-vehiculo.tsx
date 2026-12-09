'use client'

import type { ClaveDePieza } from '../../../../entities/diseno'
import { dondeVaElVehiculo } from '../../../../entities/diseno/pieza-del-vehiculo'
import { CamposDelAspectoDelItem } from '../aspecto'
import {
  errorDelAspecto,
  lugarEnElInspector,
  vaEnElInspector,
  type ApoyoDelInspector,
} from './apoyo-del-inspector'
import { UbicarEnLaHoja } from './ubicar-en-la-hoja'

export const TEXTO_DEL_VEHICULO =
  'La tarjeta del vehículo: foto, título y lote; sus avisos van en un botón. La ve quien cotiza.'
export const SIN_LUGAR_PARA_EL_VEHICULO =
  'Va suelta arriba de las secciones. «Ubicar en la hoja» la pone al final de la primera sección principal sin nivel.'

// La tarjeta del vehículo elegida (docs/GLOSARIO.md › «Lugar del vehículo»): qué es; dónde está (o «Ubicar en la hoja», si todavía no está en una sección) y, ya en
// una sección, su aspecto: su lugar en la rejilla (también con el arrastre, los bordes o Alt+flechas) y de qué lado va. Sin letra ni énfasis: la tarjeta no los usa.
export function InspectorDelVehiculo({
  apoyo,
  alUbicar,
}: {
  apoyo: ApoyoDelInspector
  alUbicar: () => void
}) {
  const { editor, ediciones } = apoyo
  const donde = dondeVaElVehiculo(editor.trabajo)
  const seccion =
    donde === null ? undefined : editor.trabajo.secciones.find((s) => s.id === donde.seccion)
  const item = seccion?.items[donde?.indice ?? -1]
  const clave: ClaveDePieza | null =
    seccion === undefined ? null : { tipo: 'vehiculo', seccion: seccion.id }
  const error = clave === null ? null : errorDelAspecto(editor, { pieza: 'item', clave })
  return (
    <div className="grid min-w-0 gap-3" data-vehiculo-del-diseno="">
      <p className="text-(length:--text-sm) text-(--color-ink-faint)">{TEXTO_DEL_VEHICULO}</p>
      {clave === null || item === undefined ? (
        <UbicarEnLaHoja apoyo={apoyo} sinLugar={SIN_LUGAR_PARA_EL_VEHICULO} alUbicar={alUbicar} />
      ) : (
        <CamposDelAspectoDelItem
          base={`${clave.seccion}__vehiculo`}
          item={item}
          lugar={lugarEnElInspector(
            apoyo,
            { pieza: 'vehiculo' },
            `${clave.seccion}__vehiculo`,
            error,
          )}
          va={vaEnElInspector(apoyo, clave, item, error)}
          ocupado={editor.ocupado}
          alPoner={(cambios) => {
            ediciones.ponerAspectoDeItem(clave, cambios)
          }}
        />
      )}
    </div>
  )
}

'use client'

import type { FilaDeLaLista } from '../../../entities/cotizador/lista-del-proyecto'
import { ListaDeCotizaciones } from './lista-de-cotizaciones'
import { NuevaCotizacion, type MonedaParaCotizar } from './nueva-cotizacion'

type Props = {
  proyectoId: string
  filas: readonly FilaDeLaLista[]
  hayMas: boolean
  monedas: readonly MonedaParaCotizar[]
  cerrado: boolean
  puedeConfigurar: boolean
  // `repuestos.editar`: lo que decide si «Aceptar» del «⋯» de una tarjeta se puede.
  puedeEditarItems: boolean
}

// La pestaña «Cotizaciones» de un proyecto (8.12-3, C11): «Nueva cotización» arriba a la derecha (también con la lista vacía), la aceptada y las demás debajo. El «⋯» de cada tarjeta abre, acepta o anula.
export function CotizacionesDelProyecto({
  proyectoId,
  filas,
  hayMas,
  monedas,
  cerrado,
  puedeConfigurar,
  puedeEditarItems,
}: Props) {
  return (
    <div className="grid gap-3">
      <NuevaCotizacion
        proyectoId={proyectoId}
        monedas={monedas}
        cerrado={cerrado}
        puedeConfigurar={puedeConfigurar}
      />
      <ListaDeCotizaciones
        proyectoId={proyectoId}
        filas={filas}
        hayMas={hayMas}
        puedeEditarItems={puedeEditarItems}
        cerrado={cerrado}
      />
    </div>
  )
}

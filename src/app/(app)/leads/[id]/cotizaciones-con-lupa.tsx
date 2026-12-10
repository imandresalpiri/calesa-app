'use client'

import type { ReactNode } from 'react'
import {
  LupaDeLasCotizacionesDelLead,
  TarjetasDelLead,
  useBusquedaDeLasCotizacionesDelLead,
} from '@/modules/cotizaciones/pantallas/listado-fichas'
import { ImagenDeLaTarjeta } from '@/modules/cotizaciones/pantallas/tarjeta-imagen'
import { TituloDeBloqueConAccion } from '@/shared/ui/ficha-en-bloques'
import { useMenusDeLasTarjetasDelLead } from '../../cotizaciones/use-menus-de-las-tarjetas'
import { useAbrirCompartirDeLaFila } from '@/modules/cotizaciones/pantallas/tarjeta-compartir'

type Props = {
  leadId: string
  // El `id` del `h2` del bloque (lo nombra la región y lo enfoca el índice).
  idDelTitulo: string
  // «Cotizar», que arma el servidor, o nada.
  accion: ReactNode
}

// El título del bloque «Cotizaciones» con su lupa y las cotizaciones del lead en tarjetas: una sola búsqueda (`?buscar_cotizaciones=`) para la lupa y las tarjetas. El módulo de
// cotizaciones dibuja la fila y esta ruta le une lo del área `tarjeta` (la imagen de la tarjeta, «Compartir» y el «⋯» con sus diálogos), porque un área no importa otra. La
// `key` empieza de cero con otro lead.
export function CotizacionesDelLeadConLupa({ leadId, idDelTitulo, accion }: Props) {
  const abrirCompartir = useAbrirCompartirDeLaFila()
  const busqueda = useBusquedaDeLasCotizacionesDelLead()
  return (
    <>
      <TituloDeBloqueConAccion
        id={idDelTitulo}
        titulo="Cotizaciones"
        accion={accion}
        lupa={<LupaDeLasCotizacionesDelLead busqueda={busqueda} />}
      />
      <TarjetasDelLead
        key={leadId}
        leadId={leadId}
        busqueda={busqueda}
        Imagen={ImagenDeLaTarjeta}
        compartir={abrirCompartir}
        usarMenus={useMenusDeLasTarjetasDelLead}
      />
    </>
  )
}

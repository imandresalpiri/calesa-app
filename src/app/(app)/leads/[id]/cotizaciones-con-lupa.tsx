'use client'

import type { RanuraReservada } from '@/modules/cotizaciones'
import { FileTextIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  LupaDeLasCotizacionesDelLead,
  TarjetasDelLead,
  useBusquedaDeLasCotizacionesDelLead,
} from '@/modules/cotizaciones/pantallas/listado-fichas'
import { ImagenDeLaTarjeta } from '@/modules/cotizaciones/pantallas/tarjeta-imagen'
import { conteoDeLaPastilla } from '@/shared/lib/conteo'
import { CabeceraDeBloque, VacioDeBloque } from '@/shared/ui/ficha-en-bloques'
import { useMenusDeLasTarjetasDelLead } from '../../cotizaciones/use-menus-de-las-tarjetas'
import { useAbrirCompartirDeLaFila } from '@/modules/cotizaciones/pantallas/tarjeta-compartir'

type Props = {
  leadId: string
  // El `id` del `h2` del bloque (lo nombra la región y lo enfoca el índice).
  idDelTitulo: string
  // «Cotizar», que arma el servidor, o nada: el de la cabecera y el del vacío.
  accion: ReactNode
  salidaDelVacio: ReactNode
  ranura: RanuraReservada
}

// La cabecera del bloque «Cotizaciones» (con la pastilla de lo que leyeron las tarjetas, su lupa y «Cotizar») y las cotizaciones del lead en tarjetas: una sola búsqueda (`?buscar_cotizaciones=`) para la lupa y las tarjetas. El módulo de
// cotizaciones dibuja la fila y esta ruta le une lo del área `tarjeta` (la imagen de la tarjeta, «Compartir» y el «⋯» con sus diálogos), porque un área no importa otra. La
// `key` empieza de cero con otro lead.
export function CotizacionesDelLeadConLupa({
  leadId,
  idDelTitulo,
  accion,
  salidaDelVacio,
  ranura,
}: Props) {
  const abrirCompartir = useAbrirCompartirDeLaFila()
  const busqueda = useBusquedaDeLasCotizacionesDelLead()
  const [leido, setLeido] = useState<{ leadId: string; leidas: number; hayMas: boolean } | null>(
    null,
  )
  return (
    <>
      <CabeceraDeBloque
        id={idDelTitulo}
        titulo="Cotizaciones"
        conteo={leido?.leadId === leadId ? conteoDeLaPastilla(leido.leidas, leido.hayMas) : null}
        accion={accion}
        lupa={<LupaDeLasCotizacionesDelLead busqueda={busqueda} />}
      />
      <TarjetasDelLead
        key={leadId}
        leadId={leadId}
        ranura={ranura}
        busqueda={busqueda}
        Imagen={ImagenDeLaTarjeta}
        compartir={abrirCompartir}
        usarMenus={useMenusDeLasTarjetasDelLead}
        alContar={(leidas, hayMas) => {
          setLeido({ leadId, leidas, hayMas })
        }}
        vacio={
          <VacioDeBloque Icono={FileTextIcon} texto="Sin cotizaciones que puedas ver.">
            {salidaDelVacio}
          </VacioDeBloque>
        }
      />
    </>
  )
}

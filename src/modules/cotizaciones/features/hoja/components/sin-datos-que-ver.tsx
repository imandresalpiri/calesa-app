'use client'

import { EstadoSinPermiso } from '@/shared/ui/estados'
import { ConElLugarDelVehiculo } from './con-el-lugar-del-vehiculo'

// Puede cotizar en el origen pero su rol no ve ningún dato de la hoja (`cotizaciones.ver`): no hay nada que dibujar ni un total que dar.
export function SinDatosQueVer() {
  return (
    <ConElLugarDelVehiculo>
      <EstadoSinPermiso
        titulo="No puedes ver esta hoja"
        descripcion="Tu rol puede cotizar en este origen, pero no ve los datos de su hoja. Pídeselo a quien administra los roles."
      />
    </ConElLugarDelVehiculo>
  )
}

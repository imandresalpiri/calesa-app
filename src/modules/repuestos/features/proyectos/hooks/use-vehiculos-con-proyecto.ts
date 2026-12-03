'use client'

import { useMemo } from 'react'
import { ok } from '@/shared/lib/errores'
import { leerProyectosDeVehiculos } from '../../../areas/proyectos/composicion.client'
import type { VehiculoEnLista, VehiculosParaElegir } from '../../../entities/proyectos/elegibles'

// Los vehículos para elegir, cada uno con el proyecto que ya tiene: lo primero lo compone `src/app` con `vehiculos`; lo segundo es de este módulo.
export function useVehiculosConProyecto(fuente: VehiculosParaElegir) {
  return useMemo(
    () => ({
      interpretar: fuente.interpretar,
      leer: async (pedido: Parameters<VehiculosParaElegir['leer']>[0]) => {
        const pagina = await fuente.leer(pedido)
        if (!pagina.ok) return pagina
        const proyectos = await leerProyectosDeVehiculos(pagina.data.filas.map((v) => v.id))
        if (!proyectos.ok) return proyectos
        return ok({
          hayMas: pagina.data.hayMas,
          filas: pagina.data.filas.map((v): VehiculoEnLista => ({
            ...v,
            proyecto: proyectos.data.get(v.id) ?? null,
          })),
        })
      },
      leerUno: async (id: string) => {
        const [vehiculo, proyectos] = await Promise.all([
          fuente.leerUno(id),
          leerProyectosDeVehiculos([id]),
        ])
        if (!vehiculo.ok) return vehiculo
        if (!proyectos.ok) return proyectos
        return ok(
          vehiculo.data === null
            ? null
            : { ...vehiculo.data, proyecto: proyectos.data.get(id) ?? null },
        )
      },
    }),
    [fuente],
  )
}

export type VehiculosConProyecto = ReturnType<typeof useVehiculosConProyecto>

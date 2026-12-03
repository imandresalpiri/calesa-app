'use client'

import { useAction } from 'next-safe-action/hooks'
import { conRed, resultadoDeAccion } from '@/shared/lib/formularios'
import { avisarConDeshacer } from '@/shared/ui/toasts'
import type { OrigenQueUsaRepuestos } from '../../../entities/usa-repuestos'
import { cerrarConAviso } from '../../resultado'
import { guardarUsaRepuestos } from '../actions/guardar-usa-repuestos'

// Encender y apagar «Usa repuestos»: reversible, se hace y se ofrece «Deshacer» con la versión que devolvió el cambio. `abiertos` son los proyectos abiertos
// que la persona tiene a la vista; si aparecieron más, la base no apaga y el aviso ofrece «Recargar».
export function useUsaRepuestos(origen: OrigenQueUsaRepuestos, abiertos: number) {
  const guardando = useAction(guardarUsaRepuestos)

  async function guardar(usa: boolean, actualizadoEnEsperado: string) {
    const pedido = { id: origen.id, actualizadoEnEsperado, usa, abiertosVistos: abiertos }
    return cerrarConAviso(resultadoDeAccion(await conRed(guardando.executeAsync(pedido))), null)
  }

  return {
    cambiar: async (usa: boolean) => {
      const resultado = await guardar(usa, origen.actualizadoEn)
      if (resultado.ok) {
        const { actualizadoEn } = resultado.data
        avisarConDeshacer(
          usa ? `«${origen.nombre}» usa repuestos` : `«${origen.nombre}» ya no usa repuestos`,
          () => {
            void guardar(!usa, actualizadoEn)
          },
        )
      }
    },
    enCurso: guardando.isPending,
  }
}

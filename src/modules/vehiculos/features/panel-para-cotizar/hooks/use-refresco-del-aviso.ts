'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import type { DatosDelAviso } from '../../../entities/subasta-cerrada'
import { useRefrescoEnElLugar } from '../../subasta/hooks/use-refresco-en-el-lugar'

// «Refrescar la subasta» del aviso de la hoja: pedir el toque, consultar, y decir cómo terminó en el mismo aviso. Si la subasta vuelve viva, la
// página deja de dibujar el aviso (la lectura del servidor se vuelve a pedir con `router.refresh()`); si sigue cerrada, lo dice. Un conflicto
// (otra persona editó el vehículo) también recarga la página para tener su versión antes de reintentar.
export function useRefrescoDelAviso(datos: DatosDelAviso) {
  const router = useRouter()
  const [actualizando, empezar] = useTransition()
  const refresco = useRefrescoEnElLugar(
    {
      vehiculoId: datos.vehiculoId,
      origenId: datos.origenId,
      entrada: datos.entrada ?? '',
      actualizadoEn: datos.actualizadoEn,
      puedeConfigurar: datos.puedeConfigurar,
    },
    () => {
      empezar(() => {
        router.refresh()
      })
    },
  )
  return { ...refresco, actualizando }
}

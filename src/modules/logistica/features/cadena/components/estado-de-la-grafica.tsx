'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { buttonVariants } from '@/shared/ui/button'
import { EstadoError, EstadoVacio } from '@/shared/ui/estados'
import { CAJA_DE_LA_FILA } from './caja-de-la-fila'

type Props = {
  // `sin_origenes`: la persona ve la logística pero ningún origen la tiene encendida. `sin_fases`: el origen todavía no tiene flujo. `error`: no se pudo leer (los orígenes o la cadena).
  tipo: 'sin_origenes' | 'sin_fases' | 'error'
  // «Configurar el flujo»: la pestaña Fases del origen, sólo para quien tiene `flujos.configurar`.
  enlaceAlFlujo?: string | undefined
  // En lugar de la fila de `/logistica`: con su mismo alto, así lo de abajo no se mueve.
  enLaFila?: boolean
}

// Los estados de la cadena que no dependen de los números: sin orígenes con la logística encendida, un origen sin fases (con el camino a configurarlas, si se puede) y el error con «Reintentar».
export function EstadoDeLaGrafica({ tipo, enlaceAlFlujo, enLaFila = false }: Props) {
  const router = useRouter()
  const enSuCaja = (estado: ReactNode) =>
    enLaFila ? (
      <div
        className={`${CAJA_DE_LA_FILA} items-center justify-center overflow-hidden rounded-(--radius-card) border border-dashed border-(--color-line)`}
      >
        {estado}
      </div>
    ) : (
      estado
    )
  if (tipo === 'sin_origenes') {
    return <EstadoVacio compacto titulo="Ningún origen tiene la logística encendida." />
  }
  if (tipo === 'sin_fases') {
    return enSuCaja(
      <EstadoVacio
        compacto
        titulo="Este origen todavía no tiene fases."
        accion={
          enlaceAlFlujo ? (
            <Link
              href={enlaceAlFlujo as Route}
              className={buttonVariants({ variant: 'outline', className: 'h-11 md:h-9' })}
            >
              Configurar el flujo
            </Link>
          ) : undefined
        }
      />,
    )
  }
  return enSuCaja(
    <EstadoError
      titulo="No se pudo cargar la cadena"
      // En la fila no entra la explicación: el título y «Reintentar».
      {...(enLaFila ? { compacto: true, descripcion: '' } : {})}
      alReintentar={() => {
        router.refresh()
      }}
    />,
  )
}

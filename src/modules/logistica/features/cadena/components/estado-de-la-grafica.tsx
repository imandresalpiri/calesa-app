'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { CloudAlertIcon, InboxIcon, type LucideIcon } from 'lucide-react'
import { Button, buttonVariants } from '@/shared/ui/button'
import { EstadoError, EstadoVacio } from '@/shared/ui/estados'
import { CAJA_DE_LA_FILA } from './caja-de-la-fila'

type Props = {
  // `sin_origenes`: la persona ve la logística pero ningún origen la tiene encendida. `sin_fases`: el origen todavía no tiene flujo. `error`: no se pudo leer (los orígenes o la cadena).
  tipo: 'sin_origenes' | 'sin_fases' | 'error'
  // «Configurar el flujo»: la pestaña Fases del origen, sólo para quien tiene `flujos.configurar`.
  enlaceAlFlujo?: string | undefined
  // En lugar de la fila de `/logistica`: en una línea con su mismo alto, así lo de abajo no se mueve.
  enLaFila?: boolean
}

// Los estados de la cadena que no dependen de los números: sin orígenes con la logística encendida, un origen sin fases (con el camino a configurarlas, si se puede) y el error con «Reintentar».
// En la fila (`enLaFila`) son una sola línea (ícono, texto y botón) del alto de la fila: lo de abajo no se mueve.
export function EstadoDeLaGrafica({ tipo, enlaceAlFlujo, enLaFila = false }: Props) {
  const router = useRouter()
  if (tipo === 'sin_origenes') {
    return <EstadoVacio compacto titulo="Ningún origen tiene la logística encendida." />
  }
  const alReintentar = () => {
    router.refresh()
  }
  if (tipo === 'sin_fases') {
    const configurar = enlaceAlFlujo ? (
      <Link
        href={enlaceAlFlujo as Route}
        className={buttonVariants({ variant: 'outline', className: 'h-11 md:h-8' })}
      >
        Configurar el flujo
      </Link>
    ) : undefined
    return enLaFila ? (
      <EnLaFila Icono={InboxIcon} texto="Este origen todavía no tiene fases." accion={configurar} />
    ) : (
      <EstadoVacio compacto titulo="Este origen todavía no tiene fases." accion={configurar} />
    )
  }
  if (!enLaFila)
    return <EstadoError titulo="No se pudo cargar la cadena" alReintentar={alReintentar} />
  return (
    <EnLaFila
      Icono={CloudAlertIcon}
      texto="No se pudo cargar la cadena"
      accion={
        <Button variant="outline" className="h-11 md:h-8" onClick={alReintentar}>
          Reintentar
        </Button>
      }
    />
  )
}

// El estado en una línea, con el alto y el borde de la fila de la cadena.
function EnLaFila({
  Icono,
  texto,
  accion,
}: {
  Icono: LucideIcon
  texto: string
  accion: ReactNode
}) {
  return (
    <div
      className={`${CAJA_DE_LA_FILA} justify-center gap-3 overflow-hidden rounded-(--radius-card) border border-dashed border-(--color-line) px-3`}
    >
      <Icono aria-hidden className="size-4 shrink-0 text-(--color-ink-faint)" />
      <p className="min-w-0 truncate text-(length:--text-sm) font-medium text-(--color-ink)">
        {texto}
      </p>
      {accion}
    </div>
  )
}

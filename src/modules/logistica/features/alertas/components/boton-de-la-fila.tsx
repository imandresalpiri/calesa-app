'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { cn } from 'cn'
import { Button, buttonVariants } from '@/shared/ui/button'
import { useEnLinea } from '@/shared/ui/use-en-linea'

export const SIN_CONEXION_EN_LA_BANDEJA = 'Sin conexión: vuelve a intentarlo cuando regrese.'

// El alto del botón de una fila: 44 px al tocar, 32 con puntero.
const ALTO_DEL_BOTON = 'h-11 md:h-8'

// El botón de una fila: el principal, o el secundario con un borde que se ve sobre la tarjeta (el de `outline` es una línea apenas).
export function clasesDelBotonDeFila(principal: boolean): string {
  return principal
    ? ALTO_DEL_BOTON
    : cn(ALTO_DEL_BOTON, 'border-(--color-line-strong) bg-(--color-surface)')
}

type Props = {
  texto: string
  href: string
  // El vehículo de la fila: el nombre accesible es «Mover: <vehículo>».
  nombre: string
  // Los grupos de máxima urgencia llevan el botón principal; el resto, con borde.
  principal: boolean
}

// La acción de una fila como botón con verbo. Sin conexión queda apagado y dice por qué.
export function BotonDeLaFila({ texto, href, nombre, principal }: Props) {
  const enLinea = useEnLinea()
  const variant = principal ? 'default' : 'outline'
  const clases = clasesDelBotonDeFila(principal)
  if (!enLinea) {
    return (
      <span title={SIN_CONEXION_EN_LA_BANDEJA}>
        <Button
          disabled
          variant={variant}
          size="sm"
          className={clases}
          aria-label={`${texto}: ${nombre}`}
        >
          {texto}
        </Button>
      </span>
    )
  }
  return (
    <Link
      href={href as Route}
      prefetch={false}
      aria-label={`${texto}: ${nombre}`}
      className={cn(buttonVariants({ variant, size: 'sm' }), clases)}
    >
      {texto}
    </Link>
  )
}

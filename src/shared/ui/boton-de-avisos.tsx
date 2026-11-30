'use client'

import { CircleAlertIcon } from 'lucide-react'
import { cn } from 'cn'
import { Button } from './button'

type Props = {
  // El nombre accesible y el tooltip: «Avisos de Asesor», «Avisos del flujo (3)». Es también el título del modal que abre.
  nombre: string
  // Con `cantidad` el botón la dibuja junto al ícono (el nombre accesible ya la dice); sin ella es sólo el ícono.
  cantidad?: number | string
  // El color del ícono y del número: nunca es lo único que dice algo (el nombre y el número van siempre).
  tono?: 'neutro' | 'aviso' | 'peligro'
  alAbrir: () => void
  className?: string
}

const TONOS = {
  neutro: 'text-(--color-ink-soft)',
  aviso: 'text-(--color-aviso-ink)',
  peligro: 'text-(--color-peligro-ink)',
} as const

// El botón de avisos: un ícono de alerta (y, si se pide, su número) que abre en un modal lo que la pantalla no dice en línea. Es de toque de 44 px en el
// celular y el número no ensancha la barra: nunca se parte ni se sale con el texto al 200 %.
export function BotonDeAvisos({ nombre, cantidad, tono = 'neutro', alAbrir, className }: Props) {
  const conNumero = cantidad !== undefined && cantidad !== ''
  return (
    <Button
      type="button"
      variant={conNumero ? 'outline' : 'ghost'}
      size={conNumero ? 'default' : 'icon-sm'}
      aria-label={nombre}
      aria-haspopup="dialog"
      title={nombre}
      className={cn(TONOS[tono], conNumero ? 'h-11 md:h-8' : 'max-md:size-11', className)}
      onClick={alAbrir}
    >
      <CircleAlertIcon aria-hidden />
      {conNumero ? <span className="tabular-nums">{cantidad}</span> : null}
    </Button>
  )
}

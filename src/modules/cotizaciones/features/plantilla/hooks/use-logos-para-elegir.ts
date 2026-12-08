'use client'

import { enviarAccion } from '@/shared/lib/enviar-accion'
import { useLecturaAlMontar } from '@/shared/ui/use-lectura-al-montar'
import { leerLogosDeLaTarjeta } from '../actions/leer-logos-de-la-tarjeta'

// Los logos de «Cuál logo», leídos cada vez que el campo se monta (al elegir «Logo» o abrir el panel en una celda de logo), con «Reintentar».
export function useLogosParaElegir(origenId: string) {
  return useLecturaAlMontar(
    () => enviarAccion(leerLogosDeLaTarjeta({ origenId }), 'No se pudieron leer los logos.'),
    `logos:${origenId}`,
  )
}

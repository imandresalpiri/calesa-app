'use client'

import { diferido } from '@/shared/ui/diferido'

// El popover se pide recién al tocar una celda de transporte: la tabla de repuestos no carga su código para dibujarse.
export const TransporteDelRepuestoDiferido = diferido(() =>
  import('./transporte-del-repuesto').then((modulo) => modulo.TransporteDelRepuestoPopover),
)

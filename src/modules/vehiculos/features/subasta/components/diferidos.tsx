'use client'

import { RefreshCwIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { diferido } from '@/shared/ui/diferido'
import { CLASE_DEL_ICONO } from './pasos-del-refresco'

// «Actualizar datos del vehículo» sale por `client.ts`, que también importa `logistica` (la bandeja): su consulta trae supabase-js, así que
// viaja aparte. Mientras llega, el mismo ícono apagado (lo que se ve no salta).
export const ActualizarDatosEnElLugarDiferido = diferido(
  () => import('./actualizar-datos-en-el-lugar').then((modulo) => modulo.ActualizarDatosEnElLugar),
  {
    aviso: 'aqui',
    enFrio: ({ titulo }) => (
      <Button
        type="button"
        variant="outline"
        size="icon"
        className={CLASE_DEL_ICONO}
        aria-label={titulo}
        title={titulo}
        disabled
      >
        <RefreshCwIcon aria-hidden />
      </Button>
    ),
  },
)

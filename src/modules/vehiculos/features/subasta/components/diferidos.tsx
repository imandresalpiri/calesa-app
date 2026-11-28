'use client'

import { RefreshCwIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { diferido } from '@/shared/ui/diferido'
import { CLASE_DE_BOTON } from './pasos-del-refresco'

// «Actualizar datos del vehículo» sale por `client.ts`, que también importa `logistica` (la bandeja): su consulta trae supabase-js, así que
// viaja aparte. Mientras llega, el mismo botón apagado (lo que se ve no salta).
export const ActualizarDatosEnElLugarDiferido = diferido(
  () => import('./actualizar-datos-en-el-lugar').then((modulo) => modulo.ActualizarDatosEnElLugar),
  {
    aviso: 'aqui',
    enFrio: () => (
      <Button type="button" variant="outline" size="sm" className={CLASE_DE_BOTON} disabled>
        <RefreshCwIcon aria-hidden />
        Actualizar datos del vehículo
      </Button>
    ),
  },
)

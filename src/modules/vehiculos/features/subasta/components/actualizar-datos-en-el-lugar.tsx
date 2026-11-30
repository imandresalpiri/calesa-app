'use client'

import { RefreshCwIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import {
  PREGUNTA_DE_ACTUALIZAR,
  SI_ACTUALIZAR,
} from '../../../entities/actualizar-datos-del-vehiculo'
import { useActualizarDatosDelVehiculo } from '../hooks/use-actualizar-datos-del-vehiculo'
import type { EntradaDelRefresco } from '../hooks/use-refresco-en-el-lugar'
import { CLASE_DEL_ICONO, PedirElToque } from './pasos-del-refresco'

type Props = {
  datos: EntradaDelRefresco
  // El nombre del ícono con la última actualización (o por qué no se puede ahora): su `aria-label` y su `title`.
  titulo: string
  // Por qué no se puede ahora (sin conexión); null si se puede.
  motivo: string | null
  // Se escribió (o hubo un conflicto): quien lo monta vuelve a leer lo que muestra.
  alActualizar: () => void
}

// «Actualizar datos del vehículo» (docs/GLOSARIO.md) como ícono, junto al botón de «Compartir la cotización»: el toque que pide confirmar
// (consultar a apibara gasta cuota) va en un popover sobre el ícono, que gira y se apaga mientras consulta. Cómo terminó lo dice un aviso.
export function ActualizarDatosEnElLugar({ datos, titulo, motivo, alActualizar }: Props) {
  const { fase, pedir, cancelar, consultar } = useActualizarDatosDelVehiculo(datos, alActualizar)
  const consultando = fase === 'consultando'
  return (
    <Popover
      open={fase === 'confirmando'}
      onOpenChange={(abierto) => {
        if (abierto) pedir()
        else cancelar()
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            className={CLASE_DEL_ICONO}
            aria-label={titulo}
            title={titulo}
            aria-busy={consultando}
            disabled={consultando || motivo !== null}
          />
        }
      >
        <RefreshCwIcon
          aria-hidden
          className={consultando ? 'animate-spin motion-reduce:animate-none' : undefined}
        />
      </PopoverTrigger>
      <PopoverContent align="end" side="top" className="max-w-(--available-width)">
        <PedirElToque
          pregunta={PREGUNTA_DE_ACTUALIZAR}
          si={SI_ACTUALIZAR}
          alConfirmar={() => void consultar()}
          alCancelar={cancelar}
        />
      </PopoverContent>
    </Popover>
  )
}

'use client'

import { Confirmar } from '@/shared/ui/confirmar'
import { salirSinPerder } from '@/shared/ui/salida-con-cambios'
import { RechazoAlRestablecer } from '../../plantillas/components/rechazo-al-restablecer'
import type { RestablecerElAcomodo } from '../hooks/use-restablecer-el-acomodo'

// La confirmación de «Restablecer» el acomodo (`?panel=restablecer-acomodo`): vuelve el de fábrica para todos y se pierde el guardado (y lo no guardado).
export function ConfirmarRestablecer({
  restablecer,
  hayCambios,
}: {
  restablecer: RestablecerElAcomodo
  hayCambios: boolean
}) {
  return (
    <Confirmar
      abierto={restablecer.abierto}
      alCerrar={restablecer.cerrar}
      alConfirmar={restablecer.confirmar}
      titulo="Restablecer el acomodo del alta"
      descripcion={
        hayCambios
          ? 'Vuelve el acomodo de fábrica para todos y se pierden el guardado y lo que cambiaste sin guardar.'
          : 'Vuelve el acomodo de fábrica para todos y se pierde el guardado.'
      }
      etiquetaConfirmar="Restablecer"
      enCurso={restablecer.enCurso}
    >
      <RechazoAlRestablecer
        rechazo={restablecer.rechazo}
        alRecargar={() => {
          salirSinPerder(() => {
            window.location.reload()
          })
        }}
      />
    </Confirmar>
  )
}

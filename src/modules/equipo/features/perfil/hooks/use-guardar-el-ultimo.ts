'use client'

import { useCallback, useRef, useState } from 'react'
import { useReintentoAlVolver } from '@/shared/ui/use-reintento-al-volver'

type Envio<Valor> = { valor: Valor }

// Guarda una preferencia que se aplica al instante: un solo guardado en vuelo, así que dos cambios seguidos no mandan dos pedidos que puedan llegar al
// revés, sino que al terminar uno se manda el último valor si cambió. Sin conexión el último valor queda esperando y se guarda al volver la red
// (`useReintentoAlVolver`); si falla con red, igual vale en esta pestaña, como las demás preferencias. `alGuardar` dice si quedó guardado.
// `sinGuardar` es verdadero desde el cambio hasta que el último valor queda guardado.
export function useGuardarElUltimo<Valor>(alGuardar: (valor: Valor) => Promise<boolean>) {
  const [pendiente, setPendiente] = useState<Envio<Valor> | null>(null)
  const deseado = useRef<Envio<Valor> | null>(null)
  const enVuelo = useRef(false)

  // Manda el valor deseado hasta que lo último enviado sea lo último pedido. Falso si un envío no quedó guardado.
  const enviar = useCallback(
    async (envio: Envio<Valor>): Promise<boolean> => {
      deseado.current = envio
      if (enVuelo.current) {
        return true
      }
      enVuelo.current = true
      try {
        // El valor pedido cambia mientras se espera la respuesta: se lee por una función, no se da por sabido.
        const pedido = (): Envio<Valor> | null => deseado.current
        let enviado: Envio<Valor> | null = null
        for (
          let siguiente = pedido();
          siguiente !== null && siguiente !== enviado;
          siguiente = pedido()
        ) {
          if (!(await alGuardar(siguiente.valor))) {
            return false
          }
          enviado = siguiente
          if (pedido() === siguiente) {
            setPendiente(null)
          }
        }
        return true
      } finally {
        enVuelo.current = false
      }
    },
    [alGuardar],
  )
  useReintentoAlVolver(pendiente, enviar)

  const guardar = useCallback(
    (valor: Valor) => {
      const envio = { valor }
      setPendiente(envio)
      void enviar(envio)
    },
    [enviar],
  )
  return { guardar, sinGuardar: pendiente !== null }
}

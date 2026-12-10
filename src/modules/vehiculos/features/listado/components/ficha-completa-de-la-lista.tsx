'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import type { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { CLAVE_DEL_VEHICULO_DEL_PANEL } from '../../acciones/claves'
import { useLoUltimoAbierto } from '../../acciones/hooks/use-lo-ultimo-abierto'
import { ModalDeFichaCompletaDiferido } from '../../ficha/components/ficha-completa/diferidos'
import { faseDe, type DatosDelOrigen, type FilaDeVehiculo } from './tipos'

type Props = Pick<DatosDelOrigen, 'origen' | 'categorias' | 'fases'> & {
  // El panel `?ver=ficha&para=<id>` de la lista.
  panel: ReturnType<typeof usePanelPorUrl>
  filas: readonly FilaDeVehiculo[]
}

// La ficha completa de un vehículo de esta página: la abre tocar su foto. Con un `para` que no está en la página no se abre nada. Mientras se cierra
// sigue mostrando el mismo vehículo.
export function FichaCompletaDeLaLista({ panel, filas, origen, categorias, fases }: Props) {
  const fila = filas.find((una) => una.id === panel.valor(CLAVE_DEL_VEHICULO_DEL_PANEL))
  const abierto = panel.abierto && fila !== undefined
  const montar = useAbiertoAlgunaVez(abierto)
  const vehiculo = useLoUltimoAbierto(abierto ? fila : null, abierto)
  if (!montar || !vehiculo) return null
  const fase = faseDe(fases, vehiculo.faseId)
  return (
    <ModalDeFichaCompletaDiferido
      abierto={abierto}
      alCerrar={panel.cerrar}
      vehiculo={vehiculo}
      origen={origen}
      categorias={categorias}
      fase={fase && { nombre: fase.nombre, color: fase.color }}
      abrirEnVehiculos
    />
  )
}

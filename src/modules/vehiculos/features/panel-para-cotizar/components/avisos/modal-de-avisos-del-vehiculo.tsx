'use client'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { useId, type ComponentProps } from 'react'
import { hrefDePanel } from '@/shared/lib/acciones-del-aviso'
import { Button } from '@/shared/ui/button'
import { Modal } from '@/shared/ui/modal'
import { salirSinPerder } from '@/shared/ui/salida-con-cambios'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import {
  ETIQUETA_DE_LA_ACCION,
  MOTIVO_SIN_RED_DEL_AVISO,
  ordenarLosAvisos,
  SIN_AVISOS,
  type AvisoDelVehiculo,
} from '../../../../entities/avisos-del-vehiculo'
import { CLAVE_DE_LISTA, PANEL_DEL_VEHICULO } from '../../claves'
import { RenglonDeSubastaCerrada } from './renglon-de-subasta-cerrada'
import { RenglonDelElegido } from './renglon-del-elegido'

type Props = {
  abierto: boolean
  alCerrar: () => void
  avisos: readonly AvisoDelVehiculo[]
  hrefLaGanamos: string | null
  // Cierra el modal y deja el botón neutro: se aplica a todos los avisos.
  alCotizarIgual: () => void
  // Antes de pasar al panel del vehículo: el foco lo toma el panel, no el botón.
  alPasarAlPanel: () => void
  focoAlCerrar: ComponentProps<typeof Modal>['focoAlCerrar']
}

// «Elegir otro vehículo»: el panel del vehículo reemplaza `?panel=` (el modal se cierra y el drawer abre; «atrás» vuelve aquí), con la lista que pida el aviso.
function useElegirOtro(alPasarAlPanel: () => void) {
  const router = useRouter()
  return (valores?: Readonly<Record<string, string>>) => {
    salirSinPerder(() => {
      alPasarAlPanel()
      const panel = {
        tipo: 'panel' as const,
        etiqueta: ETIQUETA_DE_LA_ACCION.elegir_otro,
        panel: PANEL_DEL_VEHICULO,
        ...(valores ? { valores } : {}),
      }
      router.push(hrefDePanel(panel, window.location.pathname, window.location.search) as Route)
    })
  }
}

// El modal de los avisos del vehículo (`?panel=avisos-del-vehiculo`, docs/GLOSARIO.md › «Avisos del vehículo»): un renglón por aviso, el de más peso
// primero, cada uno con su acción principal y su «⋯». Sin red, las acciones se apagan con su motivo; «Cotizar igual», al pie, sigue. Sin avisos (se
// refrescaron con el modal abierto), lo dice.
export function ModalDeAvisosDelVehiculo({
  abierto,
  alCerrar,
  avisos,
  hrefLaGanamos,
  alCotizarIgual,
  alPasarAlPanel,
  focoAlCerrar,
}: Props) {
  const enLinea = useEnLinea()
  const idSinRed = useId()
  const sinRed = enLinea ? null : idSinRed
  const elegirOtro = useElegirOtro(alPasarAlPanel)
  const ordenados = ordenarLosAvisos(avisos)
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Avisos del vehículo"
      focoAlCerrar={focoAlCerrar}
      pie={
        <Button type="button" variant="outline" className="h-11 md:h-9" onClick={alCotizarIgual}>
          Cotizar igual
        </Button>
      }
    >
      <div className="grid min-w-0 gap-4 text-(length:--text-sm)">
        {sinRed === null ? null : (
          <p id={sinRed} role="status" className="text-(--color-ink-soft)">
            {MOTIVO_SIN_RED_DEL_AVISO}
          </p>
        )}
        {ordenados.length === 0 ? (
          <p role="status">{SIN_AVISOS}</p>
        ) : (
          <ul className="grid min-w-0 gap-4 [&>li+li]:border-t [&>li+li]:border-(--color-line) [&>li+li]:pt-4">
            {ordenados.map((aviso) =>
              aviso.tipo === 'no_se_puede_usar' ? (
                <RenglonDelElegido
                  key={aviso.tipo}
                  sinRed={sinRed}
                  alElegirOtro={() => {
                    elegirOtro()
                  }}
                />
              ) : (
                <RenglonDeSubastaCerrada
                  key={aviso.tipo}
                  datos={aviso.datos}
                  hrefLaGanamos={hrefLaGanamos}
                  sinRed={sinRed}
                  alElegirOtro={() => {
                    elegirOtro({ [CLAVE_DE_LISTA]: 'cierre' })
                  }}
                />
              ),
            )}
          </ul>
        )}
      </div>
    </Modal>
  )
}

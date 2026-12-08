'use client'

import { Campo } from '@/shared/ui/campo'
import { ModalDeFormulario } from '@/shared/ui/modal-de-formulario'
import { useApertura } from '@/shared/ui/use-apertura'
import { MAXIMO_DE_ENLACES_POR_ALTA } from '../../../entities/enlaces-por-alta'
import { useModalDeEnlacesPorAlta } from '../hooks/use-modal-de-enlaces-por-alta'

export const ID_DE_ENLACES_POR_ALTA = 'alta-de-vehiculo-enlaces-por-alta'

type Props = {
  abierto: boolean
  alCerrar: () => void
  origenId: string
  guardado: number
  actualizadoEn: string
}

// «Enlaces por alta» (`?panel=enlaces-por-alta`): cuántos enlaces, VIN o lotes trae de una vez el alta de vehículo de este origen. Cada apertura
// empieza de lo guardado.
export function ModalDeEnlacesPorAlta(props: Props) {
  const apertura = useApertura(props.abierto)
  return <FormularioDeEnlacesPorAlta key={apertura} {...props} />
}

function FormularioDeEnlacesPorAlta({
  abierto,
  alCerrar,
  origenId,
  guardado,
  actualizadoEn,
}: Props) {
  const modal = useModalDeEnlacesPorAlta({ origenId, guardado, actualizadoEn, abierto, alCerrar })
  return (
    <ModalDeFormulario
      id="enlaces-por-alta"
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Enlaces por alta"
      focoInicial={() => document.getElementById(ID_DE_ENLACES_POR_ALTA)}
      formulario={modal.formulario}
      detalleDelConflicto="Lo que escribiste sigue acá."
    >
      <Campo
        nombre={ID_DE_ENLACES_POR_ALTA}
        etiqueta="Enlaces por alta"
        type="number"
        inputMode="numeric"
        min={1}
        max={MAXIMO_DE_ENLACES_POR_ALTA}
        step={1}
        value={modal.texto}
        onChange={(evento) => {
          modal.escribir(evento.target.value)
        }}
        error={modal.motivo ?? undefined}
        ayuda="Cuántos enlaces, VIN o lotes se traen de una vez al crear un vehículo de este origen. Con 1, lo traído llena el formulario y se crea con «Crear vehículo»; con más, se pegan uno por línea y se revisa cada uno."
      />
    </ModalDeFormulario>
  )
}

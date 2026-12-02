'use client'

import { ModalDeFormulario } from '@/shared/ui/modal-de-formulario'
import { useApertura } from '@/shared/ui/use-apertura'
import { LO_DEL_ORIGEN, type OrigenEnElPerfil } from '../../../entities/campo-activo-del-perfil'
import { useModalDelNuevoVehiculo } from '../hooks/use-modal-del-nuevo-vehiculo'
import { idDelSelect, SelectDelOrigen } from './select-del-origen'

type Props = {
  abierto: boolean
  alCerrar: () => void
  // Los orígenes donde la persona da de alta, con lo que eligió si sigue en el alta.
  origenes: readonly OrigenEnElPerfil[]
  apibara: boolean
}

// «Nuevo vehículo abre en» (`?panel=nuevo-vehiculo-abre-en`): un select por origen donde la persona da de alta. Cada apertura empieza de lo guardado.
export function ModalDelNuevoVehiculo(props: Props) {
  const apertura = useApertura(props.abierto)
  return <FormularioDelNuevoVehiculo key={apertura} {...props} />
}

function FormularioDelNuevoVehiculo({ abierto, alCerrar, origenes, apibara }: Props) {
  const modal = useModalDelNuevoVehiculo({ origenes, abierto, alCerrar })
  const [primero] = origenes
  return (
    <ModalDeFormulario
      id="nuevo-vehiculo-abre-en"
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Nuevo vehículo abre en"
      descripcion="Dónde queda el cursor al abrir el alta de un vehículo en cada origen. Lo que pone el origen lo elige quien lo configura."
      focoInicial={() => (primero ? document.getElementById(idDelSelect(primero.id)) : null)}
      formulario={modal.formulario}
    >
      {origenes.map((origen) => (
        <SelectDelOrigen
          key={origen.id}
          origen={origen}
          apibara={apibara}
          valor={modal.elegidos[origen.id] ?? LO_DEL_ORIGEN}
          alElegir={(valor) => {
            modal.elegir(origen.id, valor)
          }}
          error={modal.formulario.errores[origen.id]}
          deshabilitado={modal.formulario.enCurso}
        />
      ))}
    </ModalDeFormulario>
  )
}

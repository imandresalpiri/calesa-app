'use client'

import {
  NOMBRE_CORTO_DE_LA_VISTA,
  VISTAS_DE_COMPARTIR,
  type VistaDeCompartir,
} from '@/shared/lib/vista-de-compartir'
import { ModalDeFormulario } from '@/shared/ui/modal-de-formulario'
import { Opciones } from '@/shared/ui/opciones'
import { useApertura } from '@/shared/ui/use-apertura'
import { PANEL_DE_VISTA_DE_COMPARTIR } from '../../../entities/vista-de-compartir'
import { useModalDeVistaDeCompartir } from '../hooks/use-modal-de-vista-de-compartir'

const OPCIONES = VISTAS_DE_COMPARTIR.map((vista) => ({
  valor: vista,
  etiqueta: NOMBRE_CORTO_DE_LA_VISTA[vista],
}))

type Props = {
  abierto: boolean
  alCerrar: () => void
  vista: VistaDeCompartir
  actualizadoEn: string
}

// «Compartir» (`?panel=compartir`): en qué vista abre «Compartir la cotización» para quien no eligió la suya. Cada apertura empieza de lo guardado;
// la versión de la fila llega por props y nunca va en la `key` (guardar remontaría el modal y perdería lo elegido).
export function ModalDeVistaDeCompartir(props: Props) {
  const apertura = useApertura(props.abierto)
  return <FormularioDeVistaDeCompartir key={apertura} {...props} />
}

function FormularioDeVistaDeCompartir({ abierto, alCerrar, vista, actualizadoEn }: Props) {
  const modal = useModalDeVistaDeCompartir({ vista, actualizadoEn, abierto, alCerrar })
  return (
    <ModalDeFormulario
      id={PANEL_DE_VISTA_DE_COMPARTIR}
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Compartir"
      formulario={modal.formulario}
      detalleDelConflicto="Lo que elegiste sigue acá."
    >
      <Opciones
        etiqueta="Abre «Compartir la cotización» en"
        ayuda="Para quien no eligió la suya en su perfil o con la tuerca del modal."
        opciones={OPCIONES}
        valor={modal.elegida}
        alCambiar={modal.elegir}
        deshabilitado={modal.formulario.enCurso}
      />
      {modal.motivo === null ? null : (
        <p role="alert" className="text-(length:--text-sm) text-(--color-peligro-ink)">
          {modal.motivo}
        </p>
      )}
    </ModalDeFormulario>
  )
}

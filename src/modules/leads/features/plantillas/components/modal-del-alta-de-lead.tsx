'use client'

import { CampoSeleccion } from '@/shared/ui/campo-seleccion'
import { ModalDeFormulario } from '@/shared/ui/modal-de-formulario'
import { useApertura } from '@/shared/ui/use-apertura'
import type { AjustesDeLeads } from '../../../entities/ajustes-de-leads'
import type { OpcionDelCampoActivo } from '../../../entities/campo-activo-del-alta'
import { useModalDelAltaDeLead } from '../hooks/use-modal-del-alta-de-lead'

export const ID_DEL_CAMPO_ACTIVO = 'alta-de-lead-campo-activo'

type Props = {
  abierto: boolean
  alCerrar: () => void
  alta: AjustesDeLeads['alta']
  // Los dos fijos y los campos activos, en el orden de las tarjetas del alta (`opcionesDelCampoActivo`, en el servidor).
  opciones: readonly OpcionDelCampoActivo[]
}

// «Alta de lead» (`?panel=alta-de-lead`): el campo que abre activo en «Nuevo lead» para toda la empresa. Cada apertura empieza de lo
// guardado.
export function ModalDelAltaDeLead(props: Props) {
  const apertura = useApertura(props.abierto)
  return <FormularioDelAltaDeLead key={apertura} {...props} />
}

function FormularioDelAltaDeLead({ abierto, alCerrar, alta, opciones }: Props) {
  const modal = useModalDelAltaDeLead({ alta, opciones, abierto, alCerrar })
  return (
    <ModalDeFormulario
      id="alta-de-lead"
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Alta de lead"
      focoInicial={() => document.getElementById(ID_DEL_CAMPO_ACTIVO)}
      formulario={modal.formulario}
      detalleDelConflicto="Lo que elegiste sigue acá."
    >
      <CampoSeleccion
        nombre={ID_DEL_CAMPO_ACTIVO}
        etiqueta="Campo que abre activo"
        opciones={opciones}
        value={modal.campoActivo}
        onChange={(evento) => {
          modal.elegir(evento.target.value)
        }}
        error={modal.motivo ?? undefined}
        ayuda="Donde queda el cursor al abrir «Nuevo lead» y al dejarlo vacío tras guardar. Cada persona puede elegir otro en su perfil."
      />
    </ModalDeFormulario>
  )
}

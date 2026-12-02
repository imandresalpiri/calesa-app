'use client'

import { CampoSeleccion } from '@/shared/ui/campo-seleccion'
import { ModalDeFormulario } from '@/shared/ui/modal-de-formulario'
import { useApertura } from '@/shared/ui/use-apertura'
import type { OpcionDelCampoActivo } from '../../../entities/campo-activo-del-alta'
import { DE_FABRICA } from '../hooks/de-fabrica'
import { useModalDelCampoActivo } from '../hooks/use-modal-del-campo-activo'

export const ID_DEL_CAMPO_ACTIVO = 'alta-de-vehiculo-campo-activo'

type Props = {
  abierto: boolean
  alCerrar: () => void
  origenId: string
  // Lo guardado si sigue en el alta; si no, `DE_FABRICA`.
  guardado: string
  actualizadoEn: string
  // Los controles que pueden abrir activos, en el orden de las tarjetas del alta (`opcionesDelCampoActivo()`).
  opciones: readonly OpcionDelCampoActivo[]
  // El de fábrica de este origen, por su nombre: la primera opción lo dice.
  fabrica: string
}

// «Campo que abre activo» (`?panel=campo-activo`): dónde queda el cursor al abrir el alta de vehículo de este origen, para todos. Cada apertura empieza
// de lo guardado.
export function ModalDelCampoActivo(props: Props) {
  const apertura = useApertura(props.abierto)
  return <FormularioDelCampoActivo key={apertura} {...props} />
}

function FormularioDelCampoActivo({
  abierto,
  alCerrar,
  origenId,
  guardado,
  actualizadoEn,
  opciones,
  fabrica,
}: Props) {
  const modal = useModalDelCampoActivo({ origenId, guardado, actualizadoEn, abierto, alCerrar })
  return (
    <ModalDeFormulario
      id="campo-activo"
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Campo que abre activo"
      focoInicial={() => document.getElementById(ID_DEL_CAMPO_ACTIVO)}
      formulario={modal.formulario}
      detalleDelConflicto="Lo que elegiste sigue acá."
    >
      <CampoSeleccion
        nombre={ID_DEL_CAMPO_ACTIVO}
        etiqueta="Campo que abre activo"
        opciones={[
          { valor: DE_FABRICA, etiqueta: `De fábrica (${fabrica})` },
          ...opciones.map((opcion) => ({ valor: opcion.clave, etiqueta: opcion.nombre })),
        ]}
        value={modal.campoActivo}
        onChange={(evento) => {
          modal.elegir(evento.target.value)
        }}
        error={modal.motivo ?? undefined}
        ayuda="Donde queda el cursor al abrir el alta de un vehículo de este origen y al dejarla vacía tras guardar. Cada persona puede elegir otro en su perfil."
      />
    </ModalDeFormulario>
  )
}

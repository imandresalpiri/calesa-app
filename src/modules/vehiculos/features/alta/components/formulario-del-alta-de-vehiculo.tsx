'use client'

import { useRef, type ReactNode } from 'react'
import type { ControlColocado, TarjetaColocada } from '@/shared/lib/acomodo/modelo'
import { enfocarPrimerError } from '@/shared/lib/formularios'
import { RejillaDelAlta } from '@/shared/ui/acomodo/rejilla-del-alta'
import { AvisosDelFormulario } from '@/shared/ui/avisos-del-formulario'
import { CampoDeFormulario } from '@/shared/ui/campos'
import type { Fuentes } from '../../../entities/esquema'
import { TRAER_DE_LA_SUBASTA, type CampoDelAlta } from '../../../entities/modelo-del-alta'
import { useControlesDelAlta } from '../hooks/use-controles-del-alta'
import type { FormularioDeVehiculo as Estado } from '../hooks/use-formulario-de-vehiculo'

type Props = {
  id: string
  estado: Estado
  fuentes: Fuentes
  // Las tarjetas del acomodo del origen, colocadas (`aplicarElAcomodo()`).
  tarjetas: readonly TarjetaColocada<CampoDelAlta>[]
  // Lo que va en el lugar de «Traer de la subasta» (`<AltaPorSubasta>`).
  subasta?: ReactNode
  // En la edición, la ficha del vehículo: el conflicto ofrece verla.
  hrefVer?: string
  alRecargar: () => void
}

// Un vehículo en las tarjetas del acomodo de su origen (`<RejillaDelAlta>`, como «Nuevo lead»), el mismo para el alta y la edición: cada control en
// su lugar, con el estado, los motivos y el borrador de `useFormularioDeVehiculo`. Enter (o el botón del pie, `form={id}`) guarda; un rechazo lleva
// el foco al primer motivo, en el orden en que se leen las tarjetas.
export function FormularioDelAltaDeVehiculo({
  id,
  estado,
  fuentes,
  tarjetas,
  subasta,
  hrefVer,
  alRecargar,
}: Props) {
  const formulario = useRef<HTMLFormElement>(null)
  const campoDe = useControlesDelAlta(fuentes)

  async function enviar() {
    if (!(await estado.enviar(false))) {
      enfocarPrimerError(formulario.current)
    }
  }

  function dibujarControl(control: ControlColocado<CampoDelAlta>) {
    if (control.clave === TRAER_DE_LA_SUBASTA) {
      return subasta ?? null
    }
    const campo = campoDe(control)
    if (!campo) {
      return null
    }
    return (
      <CampoDeFormulario
        campo={campo}
        valor={estado.valores[campo.clave]}
        error={estado.errores[campo.clave]}
        alCambiar={(valor) => {
          estado.cambiar(campo.clave, valor)
        }}
        deshabilitado={estado.enCurso}
      />
    )
  }

  return (
    <form
      id={id}
      ref={formulario}
      noValidate
      className="@container/alta grid min-w-0 gap-4"
      onSubmit={(evento) => {
        evento.preventDefault()
        void enviar()
      }}
    >
      <AvisosDelFormulario
        enLinea={estado.enLinea}
        esperandoConexion={estado.esperandoConexion}
        enCurso={estado.enCurso}
        conflicto={estado.conflicto}
        aviso={estado.aviso}
        hrefVer={hrefVer}
        alReintentar={() => void estado.enviar(false)}
        alRecargar={alRecargar}
      />
      <RejillaDelAlta tarjetas={tarjetas} dibujarControl={dibujarControl} />
    </form>
  )
}

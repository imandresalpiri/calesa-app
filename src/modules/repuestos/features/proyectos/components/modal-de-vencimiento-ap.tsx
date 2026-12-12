'use client'

import type { RefObject } from 'react'
import { Button } from '@/shared/ui/button'
import { Campo } from '@/shared/ui/campo'
import { ModalDeFormulario } from '@/shared/ui/modal-de-formulario'
import { CLAVE_DEL_VENCIMIENTO_AP, useVencimientoAp } from '../hooks/use-vencimiento-ap'

type Props = {
  abierto: boolean
  alCerrar: () => void
  proyectoId: string
  apVenceEl: string | null
  actualizadoEn: string
  // El «⋯» del proyecto: el foco vuelve ahí al cerrar.
  boton: RefObject<HTMLButtonElement | null>
}

const ID_DEL_CAMPO = 'vencimiento-ap-fecha'
const CON_FECHA = { etiqueta: 'Guardar', enCurso: 'Guardando…' }
const SIN_FECHA = { etiqueta: 'Poner fecha', enCurso: 'Guardando…' }

// «Vencimiento AP…» del «⋯» del proyecto (`repuestos.editar`, proyecto abierto): el día hasta el que vale el AP, y «Quitar fecha» si ya hay uno. Quien lo monta le da una
// `key` por apertura: cada una empieza con el día que hay.
export function ModalDeVencimientoAp({
  abierto,
  alCerrar,
  proyectoId,
  apVenceEl,
  actualizadoEn,
  boton,
}: Props) {
  const f = useVencimientoAp({ proyectoId, apVenceEl, actualizadoEn, abierto, alCerrar })
  return (
    <ModalDeFormulario
      id="vencimiento-ap"
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Vencimiento AP"
      descripcion="Hasta cuándo vale el AP de este proyecto."
      focoInicial={() => document.getElementById(ID_DEL_CAMPO)}
      focoAlCerrar={() => boton.current ?? true}
      formulario={f}
      guardar={apVenceEl === null ? SIN_FECHA : CON_FECHA}
    >
      <Campo
        nombre={ID_DEL_CAMPO}
        etiqueta="Vence el"
        type="date"
        value={f.valor}
        onChange={(evento) => {
          f.escribir(evento.target.value)
        }}
        error={f.errores[CLAVE_DEL_VENCIMIENTO_AP]}
        disabled={f.enCurso}
      />
      {apVenceEl === null ? null : (
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          disabled={f.enCurso}
          onClick={f.quitar}
        >
          Quitar fecha
        </Button>
      )}
    </ModalDeFormulario>
  )
}

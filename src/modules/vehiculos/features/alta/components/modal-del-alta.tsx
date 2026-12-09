'use client'

import { useCallback, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { concordar, type OrigenResumen } from '@/modules/origenes/client'
import { Modal } from '@/shared/ui/modal'
import { ContextoDelModal, type AjustesDelAlta, type MarcoDelAlta } from './marco-del-alta'

type Props = {
  abierto: boolean
  origen: OrigenResumen
  // Esc y la ✕ mientras no hay formulario (leído, los decide él: con algo escrito pregunta en el pie).
  alCerrar: () => void
  focoAlCerrar: ComponentProps<typeof Modal>['focoAlCerrar']
  // El alta se cierra porque se abre otra cosa que toma el foco («Vehículo creado»).
  pasarAOtroPanel?: () => void
  // La edición de un vehículo: su título y su descripción en lugar de los del alta, y «Guardar cambios».
  edicion?: { titulo: string; descripcion: string }
  // Lo de adentro (`<CuerpoDelAlta>`): toma el marco del modal y el nombre del botón de crear con `useMarcoDelModal()`.
  children: ReactNode
}

const sinPanelSiguiente = () => undefined

// El modal de vehículo, el mismo para el alta (en el inventario y en la hoja de cotizar) y la edición (inventario y ficha): ancho, con las tarjetas del acomodo de su origen
// (docs/GLOSARIO.md › «Acomodo del alta»), como «Nuevo lead». Se queda montado y cerrado; su cuerpo cambia adentro sin volver a montarlo, y el
// pie del formulario se dibuja en el pie del modal (`EnElPie`), que queda a la vista mientras el cuerpo se desplaza.
export function ModalDelAlta({
  abierto,
  origen,
  alCerrar,
  focoAlCerrar,
  pasarAOtroPanel = sinPanelSiguiente,
  edicion,
  children,
}: Props) {
  const [pie, setPie] = useState<HTMLElement | null>(null)
  const [bloqueado, setBloqueado] = useState(false)
  const ajustes = useRef<AjustesDelAlta | null>(null)
  const registrar = useCallback((nuevos: AjustesDelAlta | null) => {
    ajustes.current = nuevos
  }, [])
  const marco = useMemo<MarcoDelAlta>(
    () => ({ pie, bloquear: setBloqueado, registrar, pasarAOtroPanel }),
    [pie, registrar, pasarAOtroPanel],
  )
  // Al abrir, el campo que abre activo si ya está dibujado; si todavía no (se lee el acomodo), lo lleva `useFocoAlLlegarAbierto`.
  const focoInicial = useCallback(() => ajustes.current?.campoActivo() ?? true, [])
  const etiqueta = edicion ? 'Guardar cambios' : `Crear ${origen.sustantivo}`
  const deAdentro = useMemo(() => ({ marco, etiqueta }), [marco, etiqueta])
  const nuevo = `${concordar(origen.genero, { m: 'Nuevo', f: 'Nueva' })} ${origen.sustantivo}`
  return (
    <Modal
      abierto={abierto}
      alCerrar={() => {
        // Quien tiene el formulario sabe qué cierra Esc: con algo escrito, pregunta en el pie.
        if (ajustes.current) {
          ajustes.current.alCerrar()
        } else {
          alCerrar()
        }
      }}
      titulo={edicion?.titulo ?? nuevo}
      descripcion={edicion?.descripcion ?? origen.nombre}
      ancho="extenso"
      bloqueado={bloqueado}
      focoInicial={focoInicial}
      focoAlCerrar={focoAlCerrar}
      pie={<div ref={setPie} className="contents" />}
    >
      <ContextoDelModal value={deAdentro}>{children}</ContextoDelModal>
    </Modal>
  )
}

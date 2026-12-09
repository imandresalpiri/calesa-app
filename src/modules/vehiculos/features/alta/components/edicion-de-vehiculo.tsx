'use client'

import type { CampoDeLayout, Categoria, OrigenResumen } from '@/modules/origenes/client'
import { focoDeQuienAbrio } from '@/shared/ui/foco-de-quien-abre'
import { useUltimo } from '@/shared/ui/use-ultimo'
import type { Vehiculo } from '../../../entities/vehiculo'
import { usePanelDeVehiculo } from '../hooks/use-panel-de-vehiculo'
import { CuerpoDeLaEdicion } from './cuerpo-de-la-edicion'
import { ModalDelAlta } from './modal-del-alta'

type Props = {
  origen: OrigenResumen
  campos: readonly CampoDeLayout[]
  categorias: readonly Categoria[]
  // El vehículo de `?editar=`, ya leído por el servidor; null si no hay o no lo puede editar.
  enEdicion: Vehiculo | null
}

// La edición de un vehículo (`?editar=<id>`), en el inventario y en la ficha: el mismo modal de tarjetas que el alta, con el acomodo de su
// origen, los datos cargados y «Guardar cambios».
export function EdicionDeVehiculo({ enEdicion, ...datos }: Props) {
  const panel = usePanelDeVehiculo()
  const editando = enEdicion !== null && panel.enEdicion === enEdicion.id ? enEdicion : null
  // Mientras se cierra, el modal sigue mostrando lo que tenía.
  const vehiculo = useUltimo(editando)
  const { origen } = datos
  return (
    <ModalDelAlta
      abierto={editando !== null}
      origen={origen}
      alCerrar={panel.cerrar}
      focoAlCerrar={focoDeQuienAbrio}
      edicion={{
        titulo: `Editar ${origen.sustantivo} · ${vehiculo?.titulo ?? ''}`,
        descripcion: `${origen.nombre} · #${String(vehiculo?.numero ?? '')}`,
      }}
    >
      {vehiculo ? (
        <CuerpoDeLaEdicion
          // Otra versión de lo que se edita (se recargó tras un conflicto) arranca de nuevo.
          key={`${vehiculo.id}-${vehiculo.actualizadoEn}`}
          {...datos}
          vehiculo={vehiculo}
          abierto={editando !== null}
          alCerrar={panel.cerrar}
        />
      ) : null}
    </ModalDelAlta>
  )
}

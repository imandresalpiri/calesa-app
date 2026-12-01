'use client'

import { useRouter } from 'next/navigation'
import { useId } from 'react'
import type { CampoDeLayout, Categoria, OrigenResumen } from '@/modules/origenes/client'
import { Drawer } from '@/shared/ui/drawer'
import { focoDeQuienAbrio } from '@/shared/ui/foco-de-quien-abre'
import { PieDelPanel } from '@/shared/ui/pie-del-panel'
import { avisarExito } from '@/shared/ui/toasts'
import { useCierreConCambios } from '@/shared/ui/use-cierre-con-cambios'
import { useUltimo } from '@/shared/ui/use-ultimo'
import type { Vehiculo } from '../../../entities/vehiculo'
import { useFormularioDeVehiculo } from '../hooks/use-formulario-de-vehiculo'
import { useFuentesDelPanel } from '../hooks/use-fuentes-del-panel'
import { usePanelDeVehiculo } from '../hooks/use-panel-de-vehiculo'
import { useSoltarTrasElEnvio, useTrasElEnvio } from '../hooks/use-tras-el-envio'
import { FormularioDeVehiculo } from './formulario-de-vehiculo'

type Datos = {
  origen: OrigenResumen
  campos: readonly CampoDeLayout[]
  categorias: readonly Categoria[]
}

type Props = Datos & {
  // El vehículo de `?editar=`, ya leído por el servidor; null si no hay o no lo puede editar.
  enEdicion: Vehiculo | null
}

type PropsDeContenido = Datos & { vehiculo: Vehiculo; alCerrar: () => void }

// Lo de adentro del panel. Se monta al abrirlo (y de nuevo si cambia la versión de lo que se edita): así cada apertura arranca de lo guardado.
// Cerrarlo no pregunta (el borrador guarda lo escrito): sólo una salida desde un aviso, que lo dejaría atrás, pregunta en el pie.
function Contenido({ origen, campos, categorias, vehiculo, alCerrar }: PropsDeContenido) {
  const idFormulario = useId()
  const router = useRouter()
  const { activos, fuentes } = useFuentesDelPanel({ origen, campos, categorias, vehiculo })
  // El aviso de guardado sale cuando el envío terminó (9-7): si cerrara antes, el panel se desmontaría con el aviso en la cola.
  const tras = useTrasElEnvio()
  const estado = useFormularioDeVehiculo({
    origenId: origen.id,
    vehiculo,
    fuentes,
    activo: true,
    alGuardar: () => {
      tras.despues(() => {
        avisarExito('Cambios guardados')
        alCerrar()
      })
    },
  })
  useSoltarTrasElEnvio(tras, estado.enCurso)
  const salida = useCierreConCambios({
    hayCambios: estado.hayCambios,
    alCerrar,
    alDescartar: estado.descartarBorrador,
  })

  return (
    <div className="grid gap-4">
      <FormularioDeVehiculo
        id={idFormulario}
        estado={estado}
        fuentes={fuentes}
        campos={activos}
        vehiculo={vehiculo}
        alRecargar={() => {
          // Trae la versión de la otra persona: lo escrito acá se descarta a propósito.
          estado.descartarBorrador()
          router.refresh()
        }}
      />
      <PieDelPanel
        salida={salida}
        idFormulario={idFormulario}
        esAlta={false}
        enCurso={estado.enCurso}
        alCancelar={alCerrar}
        alGuardarYSeguir={() => void estado.enviar(true)}
      />
    </div>
  )
}

// La edición de un vehículo (`?editar=<id>`), en el inventario y en la ficha: un panel con los datos comunes y los campos del layout de su origen,
// en bloques. El alta es otro modal (`alta-de-vehiculo.tsx`).
export function EdicionDeVehiculo({ enEdicion, ...datos }: Props) {
  const panel = usePanelDeVehiculo()
  const editando = enEdicion !== null && panel.enEdicion === enEdicion.id ? enEdicion : null
  // Mientras se cierra, el panel sigue mostrando lo que tenía.
  const vehiculo = useUltimo(editando)
  return (
    <Drawer
      abierto={editando !== null}
      alCerrar={panel.cerrar}
      titulo={vehiculo ? `Editar ${vehiculo.titulo}` : ''}
      descripcion={vehiculo ? `${datos.origen.nombre} · #${String(vehiculo.numero)}` : ''}
      ancho="amplio"
      focoAlCerrar={focoDeQuienAbrio}
    >
      {vehiculo ? (
        <Contenido
          // Otra versión de lo que se edita (se recargó tras un conflicto) arranca de nuevo.
          key={`${vehiculo.id}-${vehiculo.actualizadoEn}`}
          {...datos}
          vehiculo={vehiculo}
          alCerrar={panel.cerrar}
        />
      ) : null}
    </Drawer>
  )
}

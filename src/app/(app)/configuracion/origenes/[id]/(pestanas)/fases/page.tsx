import type { Metadata } from 'next'
import { CLAVE_DEL_FLUJO, FLUJO_DE_REPUESTOS, unParametro } from '@/shared/lib/rutas'
import { EditorDelFlujo } from '../../../../_flujo/editor-del-flujo'
import { abrirOrigen } from '../../abrir-origen'
import { idDeLaPestanaDelOrigen } from '../../id-de-pestana'
import { NoSeAbre } from '../../no-se-abre'
import { ocultoEnElLive } from '../../../../../_live/guarda'
import { QueFlujo } from './que-flujo'

export const metadata: Metadata = { title: 'Fases del origen' }

// Configuración › Orígenes › un origen › Fases: las fases por las que pasa un vehículo de este origen o, con `?flujo=repuestos`, las de los ítems de sus
// proyectos de repuestos, con sus reglas en el panel y, arriba del diagrama, los catálogos de ese flujo, cada uno en su drawer (`?panel=`). Pide
// `flujos.configurar` o los catálogos de logística en este origen (con sólo los catálogos, el diagrama se ve en lectura); nunca abre el flujo de otro.
// «Usa repuestos» lo cambia quien tiene `origenes.gestionar`.
export default async function PaginaFlujoDelOrigen({
  params,
  searchParams,
}: PageProps<'/configuracion/origenes/[id]/fases'>) {
  const oculto = await ocultoEnElLive('siempre-oculto')
  if (oculto) {
    return oculto
  }
  const [{ id }, parametros] = await Promise.all([params, searchParams])
  const abierto = await abrirOrigen(id, 'fases')
  if (abierto.tipo !== 'abierto') {
    return <NoSeAbre abierto={abierto} />
  }
  const { origen, puedeGestionar, sesion } = abierto
  const repuestos = unParametro(parametros[CLAVE_DEL_FLUJO]) === FLUJO_DE_REPUESTOS
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <QueFlujo
        origen={origen}
        repuestos={repuestos}
        vista={unParametro(parametros['vista'])}
        puedeGestionar={puedeGestionar}
      />
      <EditorDelFlujo
        key={repuestos ? 'repuestos' : 'logistica'}
        permisos={sesion.permisos}
        fijo={repuestos ? { ambito: 'repuestos', origenId: origen.id } : { origenId: origen.id }}
        seccionPedida={unParametro(parametros['seccion'])}
        panelPedido={unParametro(parametros['panel'])}
        rotuladaPor={idDeLaPestanaDelOrigen('fases')}
      />
    </div>
  )
}

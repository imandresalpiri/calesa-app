import type { Metadata } from 'next'
import { integracionActiva } from '@/modules/empresa'
import { leerLayout } from '@/modules/origenes'
import { leerLaPestanaAlta } from '@/modules/vehiculos'
import {
  AcomodoDelAltaDeVehiculoDiferido,
  TarjetaDeEnlacesPorAlta,
  TarjetaDelCampoActivo,
} from '@/modules/vehiculos/pantallas/origen-alta'
import { datosO } from '@/shared/lib/errores'
import { TarjetasDeAjustes } from '@/shared/ui/tarjetas-de-ajustes'
import { abrirOrigen } from '../../abrir-origen'
import { NoSeAbre } from '../../no-se-abre'
import { ocultoEnElLive } from '../../../../../_live/guarda'

export const metadata: Metadata = { title: 'Alta del origen' }

// Configuración › Orígenes › un origen › Alta (`origenes.gestionar`): el campo que abre activo en el alta de vehículo de este origen, sus enlaces por
// alta (sólo en uno de subasta: en uno manual no se trae nada) y el acomodo de su formulario en el editor (desde 1.024 px; debajo, en sólo lectura). Sin el permiso, la pestaña va apagada con su motivo. Un error de lectura
// sube al `error.tsx` («Reintentar»).
export default async function PaginaAltaDelOrigen({
  params,
}: PageProps<'/configuracion/origenes/[id]/alta'>) {
  const oculto = await ocultoEnElLive('siempre-oculto')
  if (oculto) {
    return oculto
  }
  const abierto = await abrirOrigen((await params).id, 'alta')
  if (abierto.tipo !== 'abierto') {
    return <NoSeAbre abierto={abierto} />
  }
  const { origen } = abierto
  const [layout, apibaraActiva] = await Promise.all([
    leerLayout(origen.id, { conUso: false }),
    origen.tipo === 'subasta' ? integracionActiva('apibara') : Promise.resolve(false),
  ])
  const { campos, categorias } = datosO(layout)
  const apibara = origen.tipo === 'subasta' && apibaraActiva
  const { alta, campoActivo } = datosO(
    await leerLaPestanaAlta(origen.id, { tipo: origen.tipo, apibara, campos }),
  )
  return (
    <div className="grid min-w-0 gap-6">
      <TarjetasDeAjustes etiqueta="Alta de vehículo">
        <TarjetaDelCampoActivo origenId={origen.id} {...campoActivo} />
        {origen.tipo === 'subasta' ? (
          <TarjetaDeEnlacesPorAlta
            origenId={origen.id}
            enlacesPorAlta={alta.enlacesPorAlta}
            actualizadoEn={alta.enlacesPorAltaActualizadoEn}
          />
        ) : null}
      </TarjetasDeAjustes>
      <AcomodoDelAltaDeVehiculoDiferido
        origen={{ id: origen.id, tipo: origen.tipo }}
        campos={campos}
        categorias={categorias}
        apibara={apibara}
        enlacesPorAlta={alta.enlacesPorAlta}
        lectura={alta.acomodo}
        actualizadoEn={alta.acomodoActualizadoEn}
      />
    </div>
  )
}

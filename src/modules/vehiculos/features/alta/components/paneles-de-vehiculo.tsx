'use client'

import { useEffect, useRef } from 'react'
import type { CampoDeLayout, Categoria, OrigenResumen } from '@/modules/origenes/client'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useUltimo } from '@/shared/ui/use-ultimo'
import type { DisponibilidadDeApibara } from '../../../entities/apibara'
import type { ParaCotizar } from '../../../entities/ruta-para-cotizar'
import type { Vehiculo } from '../../../entities/vehiculo'
import type { VehiculoCreado } from '../../../entities/vehiculo-creado'
import { useNuevoConN } from '../hooks/use-nuevo-con-n'
import { usePanelDeVehiculo } from '../hooks/use-panel-de-vehiculo'
import { vehiculoCreadoEnMemoria } from '../hooks/vehiculo-creado-en-memoria'
import { AltaDeVehiculo, EdicionDeVehiculo, ModalDeVehiculoCreado } from './diferidos'

// Lo del alta del inventario (la ficha no la tiene: desde ahí sólo se edita).
export type AltaDelInventario = {
  // Si la persona puede dar de alta en este origen (con él activo): habilita «Nuevo» y la tecla N.
  puedeCrear: boolean
  // Si el alta de un origen de subasta puede traer la ficha de apibara.
  apibara: DisponibilidadDeApibara
  // La preferencia de quien crea para este origen (`vehiculos.alta.campo_activo.<origen>`); null = no eligió.
  campoActivoPropio: string | null
  // «Cotizar este vehículo» de «Vehículo creado»: con `cotizaciones.crear` en el origen; si no, nulo.
  paraCotizar: ParaCotizar | null
  // El vehículo de `?panel=vehiculo-creado&para=<id>` leído por la página (tras recargar); null si la URL no lo nombra o ya no está.
  creado: VehiculoCreado | null
}

type Props = {
  origen: OrigenResumen
  campos: readonly CampoDeLayout[]
  categorias: readonly Categoria[]
  // El vehículo de `?editar=`, ya leído por el servidor; null si no hay o no lo puede editar.
  enEdicion: Vehiculo | null
  alta: AltaDelInventario | null
}

// El vehículo de «Vehículo creado»: el que el alta acaba de guardar o, tras recargar, el que leyó la página. Si la URL nombra uno que no está
// (borrado, de otro origen, un id inventado), el modal no se abre y la URL vuelve al inventario, una vez por id.
function useVehiculoCreado(
  id: string | null,
  delServidor: VehiculoCreado | null,
  cerrar: () => void,
): VehiculoCreado | null {
  const vehiculo =
    id === null
      ? null
      : (vehiculoCreadoEnMemoria(id) ?? (delServidor?.id === id ? delServidor : null))
  const falta = id !== null && vehiculo === null ? id : null
  const cerrado = useRef<string | null>(null)
  useEffect(() => {
    if (falta !== null && cerrado.current !== falta) {
      cerrado.current = falta
      cerrar()
    }
  })
  return vehiculo
}

// Los paneles del alta y la edición de un vehículo, una vez por pantalla (el inventario y la ficha): el alta (`?panel=nuevo`), lo que le sigue
// («Vehículo creado») y la edición (`?editar=<id>`). Cada uno pide su código la primera vez que se abre; acá queda sólo la tecla `N`.
export function PanelesDeVehiculo({ origen, campos, categorias, enEdicion, alta }: Props) {
  const panel = usePanelDeVehiculo()
  const puedeCrear = alta?.puedeCrear === true
  useNuevoConN(panel, puedeCrear)
  const altaAbierta = puedeCrear && panel.nuevoAbierto
  const conAlta = useAbiertoAlgunaVez(altaAbierta)
  const conEdicion = useAbiertoAlgunaVez(enEdicion !== null && panel.enEdicion === enEdicion.id)
  const creado = useVehiculoCreado(
    alta === null ? null : panel.creado,
    alta?.creado ?? null,
    panel.cerrar,
  )
  // Mientras «Vehículo creado» se va (la URL ya no lo trae), sigue dibujando el mismo.
  const ultimoCreado = useUltimo(creado)
  const datos = { origen, campos, categorias }
  return (
    <>
      {alta !== null && conAlta ? (
        <AltaDeVehiculo
          {...datos}
          abierto={altaAbierta}
          apibara={alta.apibara}
          campoActivoPropio={alta.campoActivoPropio}
        />
      ) : null}
      {conEdicion ? <EdicionDeVehiculo {...datos} enEdicion={enEdicion} /> : null}
      {alta !== null && ultimoCreado !== null ? (
        <ModalDeVehiculoCreado
          vehiculo={ultimoCreado}
          abierto={creado !== null}
          origen={origen}
          paraCotizar={alta.paraCotizar}
          alCerrar={panel.cerrar}
          alCrearOtro={panel.abrirOtro}
        />
      ) : null}
    </>
  )
}

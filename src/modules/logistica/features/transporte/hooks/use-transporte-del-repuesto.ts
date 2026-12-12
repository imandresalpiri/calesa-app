'use client'

import { useEffect, useState } from 'react'
import { enviarAccion, type RespuestaDeAccion } from '@/shared/lib/enviar-accion'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { leerContenedoresParaElItem } from '../../../areas/transporte/composicion.client'
import {
  cambiosDeTransporteDelItem,
  fechasSeEscribenAca,
  type ContenedorParaElItem,
  type TransporteGuardadoDelItem,
} from '../../../entities/transporte/transporte-del-item'
import { guardarTransporteDelItem } from '../actions/guardar-transporte-del-item'
import { seguirAlVehiculo } from '../actions/seguir-al-vehiculo'

const SIN_RED = 'No se pudo guardar. Reintenta.'

// El transporte del ítem como lo lee la tabla, con las versiones que hacen falta para guardarlo.
export type VersionesDelTransporte = {
  actualizadoEn: string
  contenedor: { actualizadoEn: string } | null
  embarque: { actualizadoEn: string } | null
}

// Lo que ofrece el contenedor: los primeros del origen del vehículo del proyecto (la base los acota a diez). Vacía si el flujo no usa contenedor.
function useContenedoresParaElegir(repuestoId: string): readonly ContenedorParaElItem[] {
  const [contenedores, setContenedores] = useState<readonly ContenedorParaElItem[]>([])
  useEffect(() => {
    let vigente = true
    void leerContenedoresParaElItem(repuestoId, null)
      .then((r) => {
        if (vigente && r.ok) setContenedores(r.data.filas)
      })
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [repuestoId])
  return contenedores
}

type Args = {
  repuestoId: string
  transporte: (NonNullable<TransporteGuardadoDelItem> & VersionesDelTransporte) | null
  editable: boolean
  alCerrar: () => void
  alGuardar: () => void
}

// El estado del popover «Transporte del repuesto»: lo escrito, el envío (guardar lo que cambió o marcar «Viaja con el vehículo») y el motivo si falla.
export function useTransporteDelRepuesto({
  repuestoId,
  transporte,
  editable,
  alCerrar,
  alGuardar,
}: Args) {
  const enLinea = useEnLinea()
  const contenedores = useContenedoresParaElegir(repuestoId)
  const [borrador, setBorrador] = useState({
    contenedor: transporte?.contenedor?.numero ?? '',
    zarpe: transporte?.zarpeEl ?? '',
    eta: transporte?.etaEl ?? '',
  })
  const [error, setError] = useState<string | null>(null)
  const [enCurso, setEnCurso] = useState(false)

  async function enviar<Dato>(pedido: Promise<RespuestaDeAccion<Dato>>) {
    setEnCurso(true)
    setError(null)
    const envio = await enviarAccion(pedido, 'Revisa los datos.')
    setEnCurso(false)
    if (envio.ok) {
      alGuardar()
      alCerrar()
    } else if ('sinRed' in envio) {
      setError(SIN_RED)
    } else {
      setError((envio.porCampo && Object.values(envio.porCampo)[0]) || envio.error.mensaje)
    }
  }

  const guardar = () => {
    const cambios = cambiosDeTransporteDelItem(transporte, borrador)
    if (Object.keys(cambios).length === 0) {
      alCerrar()
      return
    }
    void enviar(
      guardarTransporteDelItem({
        repuestoId,
        actualizadoEnEsperado: transporte?.actualizadoEn ?? null,
        embarqueEsperado: transporte?.embarque?.actualizadoEn ?? null,
        contenedorEsperado: transporte?.contenedor?.actualizadoEn ?? null,
        cambios,
      }),
    )
  }
  const viajaConElVehiculo = (sigue: boolean) => {
    void enviar(
      seguirAlVehiculo({
        repuestoId,
        sigue,
        actualizadoEnEsperado: transporte?.actualizadoEn ?? null,
      }),
    )
  }
  return {
    borrador,
    cambiar: (parte: Partial<typeof borrador>) => {
      setBorrador((antes) => ({ ...antes, ...parte }))
    },
    contenedores,
    error,
    enLinea,
    puedeEscribir: editable && enLinea && !enCurso,
    sigue: transporte?.sigueAlVehiculo ?? false,
    fechasPropias: fechasSeEscribenAca(transporte),
    guardar,
    viajaConElVehiculo,
  }
}

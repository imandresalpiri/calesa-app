'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { guardarPreferencia } from '@/modules/equipo/client'
import { claveDelCampoActivoDeVehiculos } from '@/shared/lib/campo-activo-del-alta'
import { enviarAccion, type Envio } from '@/shared/lib/enviar-accion'
import { avisarExito } from '@/shared/ui/toasts'
import { useEnvioDeModal } from '@/shared/ui/use-envio-de-modal'
import { olvidarAltaDelOrigen } from '../../../composicion.client'
import { LO_DEL_ORIGEN, type OrigenEnElPerfil } from '../../../entities/campo-activo-del-perfil'

const NO_SE_GUARDO = 'No se pudo guardar tu preferencia.'

type Opciones = {
  origenes: readonly OrigenEnElPerfil[]
  abierto: boolean
  alCerrar: () => void
}

// «Nuevo vehículo abre en» en su modal: un valor por origen, que parte de lo elegido si sigue en el alta (si no, de lo que pone el origen).
// Guardar manda sólo los orígenes cambiados, de a uno (una preferencia cada uno); un rechazo queda junto a su select. Al guardar, el alta de esos
// orígenes olvida lo leído (abre ya en el nuevo) y la página se vuelve a dibujar (la fila de la tarjeta).
export function useModalDelNuevoVehiculo({ origenes, abierto, alCerrar }: Opciones) {
  const router = useRouter()
  const [inicial] = useState<Readonly<Record<string, string>>>(() =>
    Object.fromEntries(
      origenes.map((origen) => [origen.id, origen.elegido?.clave ?? LO_DEL_ORIGEN]),
    ),
  )
  const [elegidos, setElegidos] = useState(inicial)
  const cambiados = origenes.filter((origen) => elegidos[origen.id] !== inicial[origen.id])

  async function guardar(): Promise<Envio<null>> {
    for (const origen of cambiados) {
      const valor = elegidos[origen.id] ?? LO_DEL_ORIGEN
      const envio = await enviarAccion(
        guardarPreferencia({
          clave: claveDelCampoActivoDeVehiculos(origen.id),
          valor: valor === LO_DEL_ORIGEN ? null : valor,
        }),
        NO_SE_GUARDO,
      )
      if (!envio.ok) {
        return 'sinRed' in envio
          ? envio
          : { ok: false, error: envio.error, porCampo: { [origen.id]: envio.error.mensaje } }
      }
      olvidarAltaDelOrigen(origen.id)
    }
    return { ok: true, data: null }
  }

  const formulario = useEnvioDeModal({
    abierto,
    hayCambios: cambiados.length > 0,
    validar: () => null,
    pedir: guardar,
    alGuardar: () => {
      avisarExito('Preferencia guardada.')
      router.refresh()
      alCerrar()
    },
  })
  return {
    elegidos,
    elegir: (origenId: string, valor: string) => {
      setElegidos((antes) => ({ ...antes, [origenId]: valor }))
      formulario.quitarMotivo(origenId)
    },
    formulario,
  }
}

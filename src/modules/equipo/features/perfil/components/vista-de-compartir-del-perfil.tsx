'use client'

import { useAction } from 'next-safe-action/hooks'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { esVistaDeCompartir, type VistaDeCompartir } from '@/shared/lib/vista-de-compartir'
import { CampoSeleccion } from '@/shared/ui/campo-seleccion'
import { avisarError } from '@/shared/ui/toasts'
import { CLAVE_DE_VISTA_DE_COMPARTIR } from '../../../entities/preferencias'
import {
  VISTA_DE_LA_EMPRESA,
  opcionesDeLaVistaDeCompartir,
} from '../../../entities/resumen-de-preferencias'
import { guardarPreferencia } from '../actions/guardar-preferencia'

export type VistaDeCompartirDelPerfil = {
  // La que eligió la persona (`null` = la de la empresa).
  elegida: VistaDeCompartir | null
  // La de la empresa, para nombrarla (`null` = no se pudo leer).
  deLaEmpresa: VistaDeCompartir | null
}

// «Abrir «Compartir» en» del modal «Preferencias» de `/perfil` (docs/GLOSARIO.md › «Vista por defecto de compartir»): se guarda al elegirla, como la
// zona horaria; «La de la empresa» borra la preferencia. La misma que cambia la tuerca de «Compartir la cotización».
export function CampoDeVistaDeCompartir({ elegida, deLaEmpresa }: VistaDeCompartirDelPerfil) {
  const [valor, setValor] = useState<string>(elegida ?? VISTA_DE_LA_EMPRESA)
  const { executeAsync, isPending } = useAction(guardarPreferencia)
  const router = useRouter()

  async function cambiar(nuevo: string) {
    const anterior = valor
    setValor(nuevo)
    const envio = await enviarAccion(
      executeAsync({
        clave: CLAVE_DE_VISTA_DE_COMPARTIR,
        valor: esVistaDeCompartir(nuevo) ? nuevo : null,
      }),
      'No se pudo guardar tu preferencia.',
    )
    if (envio.ok) {
      router.refresh()
    } else {
      setValor(anterior)
      avisarError(envio.error)
    }
  }

  return (
    <CampoSeleccion
      nombre="vista-de-compartir"
      etiqueta="Abrir «Compartir» en"
      ayuda="La vista con que se abre «Compartir la cotización». También se cambia con su tuerca."
      opciones={opcionesDeLaVistaDeCompartir(deLaEmpresa)}
      value={valor}
      disabled={isPending}
      onChange={(evento) => void cambiar(evento.target.value)}
    />
  )
}

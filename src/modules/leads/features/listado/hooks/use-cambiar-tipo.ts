'use client'

import { useAction } from 'next-safe-action/hooks'
import { useRef, useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { avisarConDeshacer, avisarError } from '@/shared/ui/toasts'
import { guardarLead } from '../../ficha/actions/guardar-lead'
import { MENSAJE_DE_VALIDACION } from '../../ficha/resultado'

type Entrada = {
  leadId: string
  tipoLeadId: string
  // La versión del lead que trajo la página (`lead_guardar` la exige: otra persona que lo cambió da `PT409`).
  actualizadoEn: string
  // El nombre de un tipo, para decir a cuál se pasó.
  nombreDelTipo: (id: string) => string
}

// Cambiar el tipo de un lead desde su tarjeta: se guarda al elegir (`lead_guardar` con sólo el tipo y la versión que se tenía) y se ofrece «Deshacer».
// Mientras viaja se dibuja el tipo pedido; si la base lo rechaza (conflicto `PT409`, sin permiso, sin red) vuelve el anterior y se avisa por qué (el conflicto
// ofrece «Recargar»). Lo que trae el servidor al releer la página (la action revalida `/leads`) manda sobre lo local. «Deshacer» usa la versión que
// devolvió el guardado, no la de la página: así no choca consigo mismo.
export function useCambiarTipo({ leadId, tipoLeadId, actualizadoEn, nombreDelTipo }: Entrada) {
  const firma = `${tipoLeadId}|${actualizadoEn}`
  const [vista, setVista] = useState(firma)
  const [tipoId, setTipoId] = useState(tipoLeadId)
  // La versión más nueva que se conoce: la de la página o la que devolvió el último guardado de esta tarjeta.
  const version = useRef(actualizadoEn)
  // El tipo vigente, para que «Deshacer» (una función de un render viejo) no compare con uno que ya cambió.
  const vigente = useRef(tipoLeadId)
  if (vista !== firma) {
    setVista(firma)
    setTipoId(tipoLeadId)
    version.current = actualizadoEn
    vigente.current = tipoLeadId
  }
  const guardar = useAction(guardarLead)

  async function cambiar(nuevo: string, conDeshacer: boolean): Promise<void> {
    const anterior = vigente.current
    const versionAnterior = version.current
    if (nuevo === anterior) {
      return
    }
    vigente.current = nuevo
    setTipoId(nuevo)
    const envio = await enviarAccion(
      guardar.executeAsync({
        id: leadId,
        actualizadoEnEsperado: versionAnterior,
        cambios: { tipoLeadId: nuevo },
      }),
      MENSAJE_DE_VALIDACION,
    )
    if (!envio.ok) {
      vigente.current = anterior
      setTipoId(anterior)
      avisarError(envio.error)
      return
    }
    version.current = envio.data.actualizadoEn
    if (conDeshacer) {
      avisarConDeshacer(`Tipo cambiado a «${nombreDelTipo(nuevo)}».`, () => {
        void cambiar(anterior, false)
      })
    }
  }

  return {
    tipoId,
    enCurso: guardar.isPending,
    cambiar: (nuevo: string) => cambiar(nuevo, true),
  }
}

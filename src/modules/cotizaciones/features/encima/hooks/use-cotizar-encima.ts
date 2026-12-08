'use client'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { useAction } from 'next-safe-action/hooks'
import { useRef, useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { avisar, avisarExito } from '@/shared/ui/toasts'
import {
  AVISO_YA_HABIA,
  avisoDeCreada,
  type ResultadoDeEncima,
} from '../../../entities/resultado-de-encima'
import { rutaDeLaCotizacion } from '../../../entities/ruta-de-la-hoja'
import { cotizarEncima } from '../actions/cotizar-encima'
import { cotizarEncimaEnPar } from '../actions/cotizar-encima-en-par'

const MENSAJE_DE_VALIDACION = 'No se pudo cotizar encima.'
const PERDIDA: ResultadoDeEncima = { tipo: 'perdida' }
const segundos = new Map<string, string>()
// El id de la hermana nueva para un intento: uno por intento, el mismo si se reintenta.
function segundoId(intento: string): string {
  const ya = segundos.get(intento)
  if (ya) return ya
  const nuevo = crypto.randomUUID()
  segundos.set(intento, nuevo)
  return nuevo
}

// «Cotizar encima» de una guardada: un envío a la vez, con un intento (el id de la nueva) que **sólo se conserva tras una pérdida**: reintentar devuelve la misma y no crea otra. Cualquier
// otra respuesta (también un rechazo) lo olvida, y el próximo toque lleva uno nuevo. Con la nueva creada avisa —lo descartado también, porque la página cambia— y navega a ella; el
// botón queda ocupado hasta que la navegación lo desmonte.
// Con `enPar` (las dos hermanas en el orden de las opciones y la posición de la abierta: glosario «Cotizaciones hermanas»), crea el par nuevo en el acto.
// Con `abrirLaQueYaHay` (el «+» de «Compartir»), si ya tenía una versión nueva que quien mira ve, la abre con `AVISO_YA_HABIA` en vez de decirlo; `abrir(id)` hace lo mismo
// sin preguntar a la base (ya se sabía al abrir el panel). Las dos dejan el botón ocupado, como la creada.
export function useCotizarEncima({
  anterior,
  enPar = null,
  abrirLaQueYaHay = false,
}: {
  anterior: string
  enPar?: { anteriores: [string, string]; cual: 0 | 1 } | null
  abrirLaQueYaHay?: boolean
}) {
  const router = useRouter()
  const ejecutar = useAction(cotizarEncima)
  const ejecutarEnPar = useAction(cotizarEncimaEnPar)
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<ResultadoDeEncima | null>(null)
  const intento = useRef<string | null>(null)
  const ocupado = useRef(false)

  // Un toque a la vez: lo toma o dice que ya hay uno en vuelo.
  const tomar = (): boolean => {
    if (ocupado.current) {
      return false
    }
    ocupado.current = true
    setEnviando(true)
    setResultado(null)
    return true
  }

  const irALaQueYaHay = (id: string) => {
    avisar(AVISO_YA_HABIA)
    router.push(rutaDeLaCotizacion(id) as Route)
  }

  const cotizar = async () => {
    if (!tomar()) {
      return
    }
    intento.current ??= crypto.randomUUID()
    // El segundo id del par sale del primero: el mismo intento vuelve a mandar los mismos dos.
    const envio = await enviarAccion(
      enPar
        ? ejecutarEnPar.executeAsync({
            ...enPar,
            intentos: [intento.current, segundoId(intento.current)],
          })
        : ejecutar.executeAsync({ anterior, intento: intento.current }),
      MENSAJE_DE_VALIDACION,
    )
    // Lo que no llegó (sin red, un error del servidor) es una pérdida: no se sabe si entró.
    const obtenido = envio.ok ? envio.data : PERDIDA
    if (obtenido.tipo !== 'perdida') {
      intento.current = null
    }
    if (obtenido.tipo === 'creada') {
      avisarExito(avisoDeCreada(obtenido))
      router.push(rutaDeLaCotizacion(obtenido.id) as Route)
      return
    }
    if (abrirLaQueYaHay && obtenido.tipo === 'ya_tiene' && obtenido.id !== null) {
      irALaQueYaHay(obtenido.id)
      return
    }
    setResultado(obtenido)
    setEnviando(false)
    ocupado.current = false
  }

  // «Recargar»: vuelve a pedir la página al servidor (la cotización cambió, o ya no se puede cotizar encima).
  const recargar = () => {
    setResultado(null)
    router.refresh()
  }

  const abrir = (id: string) => {
    if (tomar()) {
      irALaQueYaHay(id)
    }
  }

  return { enviando, resultado, cotizar, recargar, abrir }
}

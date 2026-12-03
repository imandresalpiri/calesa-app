'use client'

import { parseAsString, useQueryStates } from 'nuqs'
import { useEffect, useMemo, useRef } from 'react'
import { abrirConVuelta, useVueltaDelFoco } from '@/shared/ui/vuelta-del-foco'
import {
  CLAVE_DEL_DESTINO,
  CLAVES_DE_LAS_CAPAS,
  claveDelDialogo,
  dialogoPedido,
  hayOtraCapa,
  type DialogoDeQueFalta,
  type TipoDeDialogo,
} from '../../../entities/mover/dialogo-de-que-falta'
import { CLAVE_DE_FASE_VISTA } from '../../../entities/mover/fase-vista'

const CLAVE_DE_PANEL = 'panel'

// El modal de «Qué falta» en la URL (`entities/mover/dialogo-de-que-falta.ts`). Abrirlo desde un renglón suma al historial; cambiar lo que muestra (de los requisitos a
// mover, o lo que se abre solo) y cerrar lo reemplazan. `volverAlSalir()` anota el modal que una acción va a pisar (el panel de un pago ocupa `?panel=`): cuando no queda
// nada encima, vuelve.
export function useDialogoDeQueFalta(unidad: 'vehiculo' | 'repuesto') {
  const clave = claveDelDialogo(unidad)
  const parsers = useMemo(
    () =>
      Object.fromEntries(
        [clave, CLAVE_DEL_DESTINO, CLAVE_DE_FASE_VISTA, CLAVE_DE_PANEL, ...CLAVES_DE_LAS_CAPAS].map(
          (c) => [c, parseAsString],
        ),
      ),
    [clave],
  )
  const [valores, escribir] = useQueryStates(parsers)
  const destino = valores[CLAVE_DEL_DESTINO] ?? null
  const pedido = dialogoPedido(valores[clave] ?? null, destino)
  const apartado = hayOtraCapa({
    panel: valores[CLAVE_DE_PANEL] ?? null,
    hueco: valores['hueco'] ?? null,
    seccion: valores['seccion'] ?? null,
    pedir: valores['pedir'] ?? null,
  })
  useVueltaDelFoco(clave, pedido !== null)

  const reemplazar = (tipo: TipoDeDialogo, a: string) =>
    escribir({ [clave]: tipo, [CLAVE_DEL_DESTINO]: a, [CLAVE_DE_FASE_VISTA]: null })

  const porVolver = useRef<DialogoDeQueFalta | null>(null)
  useEffect(() => {
    const anotado = porVolver.current
    if (anotado && pedido === null && !apartado) {
      porVolver.current = null
      void reemplazar(anotado.tipo, anotado.destino)
    }
  })

  return {
    pedido,
    // `?destino=` aunque no haya modal: lo pone el botón del siguiente al abrir el panel de un ítem.
    destino,
    faseVista: valores[CLAVE_DE_FASE_VISTA] ?? null,
    apartado,
    abrir: (tipo: TipoDeDialogo, a: string) => {
      abrirConVuelta(
        clave,
        () => escribir({ [clave]: tipo, [CLAVE_DEL_DESTINO]: a }, { history: 'push' }),
        pedido !== null,
      )
    },
    reemplazar,
    cerrar: () =>
      escribir({ [clave]: null, [CLAVE_DEL_DESTINO]: null, [CLAVE_DE_FASE_VISTA]: null }),
    volverAlSalir: () => {
      porVolver.current = pedido
    },
  }
}

export type DialogoPorUrl = ReturnType<typeof useDialogoDeQueFalta>

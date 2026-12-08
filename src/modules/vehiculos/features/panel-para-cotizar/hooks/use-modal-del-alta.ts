'use client'

import { parseAsString, useQueryStates } from 'nuqs'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CLAVE_DE_CURSOR } from '@/shared/lib/filtros'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { CLAVE_DE_BUSQUEDA, PANEL_DEL_VEHICULO, PANEL_NUEVO_VEHICULO } from '../claves'

const PARAMETROS = { [CLAVE_DE_BUSQUEDA]: parseAsString, [CLAVE_DE_CURSOR]: parseAsString }

// Lo que se pide al crear desde el panel: lo tipeado en su buscador y si hay que traerlo de la subasta.
export type PedidoDeAlta = { texto: string; traer: boolean }

// El modal del alta de vehículo de la hoja de cotizar en la URL (`?panel=nuevo-vehiculo`), que sale del panel del vehículo y vuelve a él. Va en la
// carga en frío de la hoja (la usa la barra): sólo URL.
export function useModalDelAlta() {
  const modal = usePanelPorUrl(PANEL_NUEVO_VEHICULO, [], { volverA: PANEL_DEL_VEHICULO })
  const [, escribir] = useQueryStates(PARAMETROS, { history: 'replace' })
  // Consultar a apibara al abrir: sólo si se acaba de decidir traer (cada consulta gasta cuota); recargar o «adelante» no vuelven a consultar.
  const [consultar, setConsultar] = useState(false)
  // Si la entrada del modal la sumó esta pantalla, cerrarlo es «atrás» (la del panel sigue debajo, con lo buscado).
  const sumada = useRef(false)
  const abriendo = useRef(false)
  const consultado = useCallback(() => {
    setConsultar(false)
  }, [])
  useEffect(() => {
    if (!modal.abierto) {
      sumada.current = false
    }
  }, [modal.abierto])
  return {
    abierto: modal.abierto,
    consultar,
    consultado,
    abrir: ({ texto, traer }: PedidoDeAlta) => {
      if (abriendo.current) {
        return
      }
      abriendo.current = true
      // Primero lo tipeado queda en la entrada del panel (puede ir adelante de la URL); después se suma la del modal.
      void escribir({ [CLAVE_DE_BUSQUEDA]: texto.trim() || null, [CLAVE_DE_CURSOR]: null }).then(
        () => {
          abriendo.current = false
          sumada.current = true
          setConsultar(traer)
          modal.abrir()
        },
      )
    },
    cerrar: () => {
      if (sumada.current) {
        sumada.current = false
        window.history.back()
      } else {
        modal.cerrar()
      }
    },
  }
}

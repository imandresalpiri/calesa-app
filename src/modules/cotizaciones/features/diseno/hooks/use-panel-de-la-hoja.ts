'use client'

import { parseAsString, useQueryStates } from 'nuqs'
import { CLAVE_DE_PANEL } from '@/shared/lib/filtros'
import { abrirConVuelta, useVueltaDelFoco } from '@/shared/ui/vuelta-del-foco'
import {
  PANEL_AVISOS_DEL_DISENO,
  PANEL_SIN_LUGAR,
} from '../../../entities/diseno/paneles-de-la-hoja'

const PARAMETROS = { [CLAVE_DE_PANEL]: parseAsString }

// Lo que el editor de la hoja abre aparte del inspector, en la URL: el drawer `?panel=sin-lugar` y el modal `?panel=avisos-del-diseno` (uno a la vez: cualquier otro
// `?panel=` de la pestaña —publicar, nuevo nivel— lo reemplaza). Abrir suma al historial («atrás» lo cierra); cerrar quita la clave. Sin `shallow: false`: abrirlo no
// necesita al servidor. Un solo hook para los dos porque `useVueltaDelFoco` se llama una vez por clave.
export function usePanelDeLaHoja() {
  const [url, setUrl] = useQueryStates(PARAMETROS)
  const panel = url[CLAVE_DE_PANEL]
  const sinLugar = panel === PANEL_SIN_LUGAR
  const avisos = panel === PANEL_AVISOS_DEL_DISENO
  useVueltaDelFoco(CLAVE_DE_PANEL, sinLugar || avisos)
  const abrir = (valor: string, abierto: boolean) => {
    abrirConVuelta(
      CLAVE_DE_PANEL,
      () => setUrl({ [CLAVE_DE_PANEL]: valor }, { history: 'push' }),
      abierto,
    )
  }
  return {
    sinLugar,
    avisos,
    abrirSinLugar: () => {
      abrir(PANEL_SIN_LUGAR, sinLugar)
    },
    abrirAvisos: () => {
      abrir(PANEL_AVISOS_DEL_DISENO, avisos)
    },
    // Cierra el que esté abierto (no toca un `?panel=` ajeno: publicar, nuevo nivel).
    cerrar: () => {
      if (sinLugar || avisos) void setUrl({ [CLAVE_DE_PANEL]: null })
    },
  }
}

export type PanelDeLaHoja = ReturnType<typeof usePanelDeLaHoja>

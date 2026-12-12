'use client'

import { parseAsString, useQueryStates } from 'nuqs'
import { useMemo } from 'react'
import { CLAVE_DE_PANEL } from '@/shared/lib/filtros'
import { useApertura } from '@/shared/ui/use-apertura'
import { useUltimo } from '@/shared/ui/use-ultimo'
import { abrirConVuelta, useVueltaDelFoco } from '@/shared/ui/vuelta-del-foco'
import type { TablaDeAyuda } from '../../../entities/cotizador/ayuda'

// El modal de una tabla de ayuda en la URL: `?panel=ayuda-al-cotizar&tabla=<id|nueva>`. Abrir suma al historial («atrás» lo cierra) y cerrar quita las
// dos claves. Una que se edita tiene que estar en lo leído; si desaparece con el modal abierto, sigue a la vista y dice por qué ya no se guarda. La tabla
// que llega cambia con lo leído (tras «Recargar», trae la versión nueva) sin remontar el modal.
export const PANEL_AYUDA_AL_COTIZAR = 'ayuda-al-cotizar'
const CLAVE_DE_LA_TABLA = 'tabla'
const NUEVA = 'nueva'
const YA_NO_ESTA = 'Ya no está: otra persona la cambió. Cierra y recarga para ver lo nuevo.'

const PARAMETROS = { [CLAVE_DE_PANEL]: parseAsString, [CLAVE_DE_LA_TABLA]: parseAsString }
const SIN_PANEL = { [CLAVE_DE_PANEL]: null, [CLAVE_DE_LA_TABLA]: null }

type Abierto = { tabla: TablaDeAyuda | null }

export function useModalDeTablaDeAyuda(tablas: readonly TablaDeAyuda[]) {
  const [url, setUrl] = useQueryStates(PARAMETROS)
  const pedida = url[CLAVE_DE_PANEL] === PANEL_AYUDA_AL_COTIZAR ? url[CLAVE_DE_LA_TABLA] : null
  // Estable entre renders (`useUltimo` lo exige): sólo cambia con la URL o con lo leído.
  const abierto = useMemo<Abierto | null>(() => {
    if (pedida === null) return null
    if (pedida === NUEVA) return { tabla: null }
    const tabla = tablas.find((t) => t.id === pedida)
    return tabla ? { tabla } : null
  }, [pedida, tablas])
  const pedido = pedida !== null
  useVueltaDelFoco(CLAVE_DE_PANEL, pedido)
  const apertura = useApertura(pedido)
  const ultimo = useUltimo(abierto)
  // Se editaba una tabla que ya no está en lo leído: el modal sigue con lo último que mostró.
  const sigue = pedido && abierto === null && ultimo !== null
  return {
    abierto: abierto !== null || sigue,
    apertura,
    tabla: (abierto ?? ultimo)?.tabla ?? null,
    noDisponible: sigue ? YA_NO_ESTA : null,
    abrir: (id: string | null) => {
      abrirConVuelta(CLAVE_DE_PANEL, () =>
        setUrl(
          { [CLAVE_DE_PANEL]: PANEL_AYUDA_AL_COTIZAR, [CLAVE_DE_LA_TABLA]: id ?? NUEVA },
          { history: 'push' },
        ),
      )
    },
    cerrar: () => {
      void setUrl(SIN_PANEL)
    },
  }
}

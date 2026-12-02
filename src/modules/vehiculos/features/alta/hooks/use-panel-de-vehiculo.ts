'use client'

import { parseAsString, useQueryStates } from 'nuqs'
import { CLAVE_DE_CURSOR, CLAVE_DE_PANEL } from '@/shared/lib/filtros'
import { recordarQuienAbre } from '@/shared/ui/foco-de-quien-abre'
import { abrirConVuelta, useVueltaDelFoco } from '@/shared/ui/vuelta-del-foco'
import {
  CLAVE_DEL_VEHICULO_CREADO,
  PANEL_VEHICULO_CREADO,
  vehiculoCreadoDeLaUrl,
} from '../../../entities/vehiculo-creado'
import { CLAVE_DE_EDICION, PANEL_NUEVO } from '../claves'

const PARAMETROS = {
  [CLAVE_DE_PANEL]: parseAsString,
  [CLAVE_DE_EDICION]: parseAsString,
  [CLAVE_DE_CURSOR]: parseAsString,
  [CLAVE_DEL_VEHICULO_CREADO]: parseAsString,
}

// Qué panel del inventario está abierto, en la URL: `?panel=nuevo` (el alta), `?panel=vehiculo-creado&para=<id>` (lo que le sigue) o
// `?editar=<id>`. Abrir suma al historial («atrás» lo cierra; tras recargar, devuelve el foco a quien lo abrió: `vuelta-del-foco.ts`); del alta a
// «Vehículo creado» y de vuelta («Crear otro vehículo») se reemplaza la entrada. `shallow: false`: para editar y tras crear, el servidor trae el
// vehículo (y la lista, con lo nuevo). Se llama en cada fila del inventario: la vuelta es un ref y dos efectos por clave, que corren al abrir o cerrar.
export function usePanelDeVehiculo() {
  const [parametros, setParametros] = useQueryStates(PARAMETROS, { shallow: false })
  const nuevoAbierto = parametros[CLAVE_DE_PANEL] === PANEL_NUEVO
  const creado = vehiculoCreadoDeLaUrl(
    parametros[CLAVE_DE_PANEL],
    parametros[CLAVE_DEL_VEHICULO_CREADO],
  )
  const enEdicion = parametros[CLAVE_DE_EDICION]
  useVueltaDelFoco(CLAVE_DE_PANEL, nuevoAbierto || creado !== null)
  useVueltaDelFoco(CLAVE_DE_EDICION, enEdicion !== null)
  return {
    nuevoAbierto,
    creado,
    enEdicion,
    abrirNuevo: () => {
      recordarQuienAbre()
      abrirConVuelta(
        CLAVE_DE_PANEL,
        () =>
          setParametros(
            { [CLAVE_DE_PANEL]: PANEL_NUEVO, [CLAVE_DE_EDICION]: null },
            { history: 'push' },
          ),
        nuevoAbierto,
      )
    },
    editar: (id: string) => {
      recordarQuienAbre()
      abrirConVuelta(
        CLAVE_DE_EDICION,
        () =>
          setParametros({ [CLAVE_DE_PANEL]: null, [CLAVE_DE_EDICION]: id }, { history: 'push' }),
        enEdicion === id,
      )
    },
    cerrar: () => {
      void setParametros({
        [CLAVE_DE_PANEL]: null,
        [CLAVE_DE_EDICION]: null,
        [CLAVE_DEL_VEHICULO_CREADO]: null,
      })
    },
    // Después de un alta: lo nuevo está en la primera página.
    cerrarYVolverAlPrincipio: () => {
      void setParametros({
        [CLAVE_DE_PANEL]: null,
        [CLAVE_DE_EDICION]: null,
        [CLAVE_DE_CURSOR]: null,
      })
    },
    // Del alta recién guardada a «Vehículo creado», en la misma entrada y en la primera página (ahí está lo nuevo).
    abrirCreado: (id: string) => {
      void setParametros(
        {
          [CLAVE_DE_PANEL]: PANEL_VEHICULO_CREADO,
          [CLAVE_DEL_VEHICULO_CREADO]: id,
          [CLAVE_DE_CURSOR]: null,
        },
        { history: 'replace' },
      )
    },
    // «Crear otro vehículo» (o la `N` con «Vehículo creado» abierto): el alta otra vez, en la misma entrada (quedó vacía al guardar).
    abrirOtro: () => {
      void setParametros(
        { [CLAVE_DE_PANEL]: PANEL_NUEVO, [CLAVE_DEL_VEHICULO_CREADO]: null },
        { history: 'replace' },
      )
    },
  }
}

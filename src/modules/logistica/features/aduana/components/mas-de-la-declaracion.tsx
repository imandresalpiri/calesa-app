'use client'

import type { AccionDeMenu } from '@/shared/ui/lista/acciones'
import { MasAcciones } from '@/shared/ui/lista/mas-acciones'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import type { DeclaracionLeida } from '../../../entities/aduana/declaracion'
import { useAsignarElCanal } from '../hooks/use-asignar-el-canal'
import { MENSAJE_SIN_VEHICULOS_PARA_EL_CANAL, useCanalPorUrl } from '../hooks/use-canal-por-url'
import { usePanelDeDeclaracion } from '../hooks/use-panel-de-declaracion'
import { ConfirmarAsignarCanalDiferido } from './diferidos'

// El «⋯» de la declaración (sólo con `logistica.aduana.gestionar`, la base lo vuelve a exigir): «Editar» y «Asignar canal» / «Cambiar canal». Sin vehículos el canal no se
// asigna y el menú lo dice (la base lo exige). La confirmación se pide al usarse (`diferido()`).
export function MasDeLaDeclaracion({ declaracion }: { declaracion: DeclaracionLeida }) {
  const panel = usePanelDeDeclaracion()
  const enLinea = useEnLinea()
  const hayVehiculos = declaracion.vehiculos.length > 0
  const canal = useCanalPorUrl({ puedeGestionar: true, hayVehiculos })
  const asignar = useAsignarElCanal(declaracion)
  const montar = useAbiertoAlgunaVez(canal.abierto)
  const motivo = !enLinea
    ? 'Sin conexión.'
    : hayVehiculos
      ? null
      : MENSAJE_SIN_VEHICULOS_PARA_EL_CANAL
  const acciones: AccionDeMenu[] = [
    {
      tipo: 'accion',
      clave: 'editar',
      etiqueta: 'Editar',
      despuesDeCerrar: true,
      deshabilitada: !enLinea,
      alElegir: () => {
        panel.abrirEdicion(declaracion.id)
      },
    },
    {
      tipo: 'accion',
      clave: 'canal',
      etiqueta: declaracion.canal ? 'Cambiar canal' : 'Asignar canal',
      despuesDeCerrar: true,
      deshabilitada: motivo !== null,
      alElegir: canal.abrir,
    },
    ...(motivo === null ? [] : [{ tipo: 'nota', clave: 'motivo', texto: motivo } as const]),
  ]
  return (
    <MasAcciones nombre={`la declaración ${declaracion.numero}`} acciones={acciones} conBorde>
      {montar ? (
        <ConfirmarAsignarCanalDiferido
          declaracion={declaracion}
          abierto={canal.abierto}
          asignar={asignar}
          alCerrar={canal.cerrar}
        />
      ) : null}
    </MasAcciones>
  )
}

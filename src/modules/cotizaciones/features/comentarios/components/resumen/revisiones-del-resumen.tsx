'use client'

import { useState } from 'react'
import { useRegional } from '@/shared/ui/regional'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { ContenidoDeRevisiones } from '../../../revisiones/components/contenido-de-revisiones'
import { RestaurarRevision } from '../../../revisiones/components/restaurar-revision'
import { CLAVE_DE_REVISION, PANEL_DE_RESTAURAR } from '../../../revisiones/hooks/urls-de-revisiones'
import { useRevisiones } from '../../../revisiones/hooks/use-revisiones'

// «Revisiones» del resumen: las mismas del panel de la guardada (de a `TAMANO_DE_VER_MAS` por cursor, «Ir a una fecha», el tope), leídas al abrir la pestaña. Lo leído es de la
// cotización abierta: con otra, el resumen monta la pestaña de nuevo. Con permiso y en una preventa, cada una que no es la actual se puede restaurar, como allá.
export function RevisionesDelResumen({
  cotizacionId,
  numero,
  puedeRestaurar,
}: {
  cotizacionId: string
  numero: number
  puedeRestaurar: boolean
}) {
  const { zonaHoraria } = useRegional()
  // La «versión» es la cotización y cuántas veces se restauró aquí: el resumen no sabe cuándo se guardó por última vez, y al reabrirlo la pestaña vuelve a leer.
  const [restauradas, setRestauradas] = useState(0)
  const revisiones = useRevisiones({
    cotizacionId,
    version: `${cotizacionId}:${String(restauradas)}`,
    abierto: true,
  })
  const restaurar = usePanelPorUrl(PANEL_DE_RESTAURAR, [CLAVE_DE_REVISION])
  return (
    <>
      <ContenidoDeRevisiones
        revisiones={revisiones}
        zona={zonaHoraria}
        alRestaurar={
          puedeRestaurar
            ? (revision) => {
                restaurar.abrir({ [CLAVE_DE_REVISION]: String(revision) })
              }
            : null
        }
      />
      <RestaurarRevision
        puede={puedeRestaurar}
        cotizacionId={cotizacionId}
        numero={numero}
        alCambiar={() => {
          setRestauradas((n) => n + 1)
        }}
      />
    </>
  )
}

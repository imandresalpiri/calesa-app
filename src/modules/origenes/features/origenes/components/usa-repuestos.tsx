'use client'

import { Interruptor } from '@/shared/ui/interruptor'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { useRevisionAlAbrir } from '@/shared/ui/use-revision-al-abrir'
import {
  AYUDA_DE_USA_REPUESTOS,
  MOTIVO_SIN_CAMBIAR_USA_REPUESTOS,
  PANEL_APAGAR_REPUESTOS,
  motivoParaNoConfirmarApagar,
  type OrigenQueUsaRepuestos,
} from '../../../entities/usa-repuestos'
import { useUsaRepuestos } from '../hooks/use-usa-repuestos'
import { ConfirmarApagarRepuestosDiferido } from './diferidos'

type Props = {
  origen: OrigenQueUsaRepuestos
  // Los proyectos de repuestos abiertos (hasta el tope + 1); nulo = quien mira no gestiona los orígenes: el interruptor va apagado con su motivo.
  abiertos: number | null
}

// «Usa repuestos», en la pestaña Fases de un origen. Muestra lo que dice la base: se mueve cuando el cambio se guardó. Encender y apagar sin proyectos abiertos
// se hacen directo, con «Deshacer»; apagar con abiertos pide confirmar (`?panel=apagar-repuestos`) y dice cuántos.
export function UsaRepuestos({ origen, abiertos }: Props) {
  const { cambiar, enCurso } = useUsaRepuestos(origen, abiertos ?? 0)
  const panel = usePanelPorUrl(PANEL_APAGAR_REPUESTOS)
  const rechazado = useRevisionAlAbrir(
    panel.abierto ? PANEL_APAGAR_REPUESTOS : null,
    motivoParaNoConfirmarApagar(origen, abiertos),
    panel.cerrar,
  )
  const abierto = panel.abierto && !rechazado
  const montar = useAbiertoAlgunaVez(abierto)

  return (
    <>
      <Interruptor
        titulo="Usa repuestos"
        ayuda={abiertos === null ? MOTIVO_SIN_CAMBIAR_USA_REPUESTOS : AYUDA_DE_USA_REPUESTOS}
        valor={origen.usaRepuestos}
        deshabilitado={abiertos === null || enCurso}
        alCambiar={(usa) => {
          if (!usa && (abiertos ?? 0) > 0) {
            panel.abrir()
          } else {
            void cambiar(usa)
          }
        }}
      />
      {montar ? (
        <ConfirmarApagarRepuestosDiferido
          nombre={origen.nombre}
          abiertos={abiertos ?? 0}
          abierto={abierto}
          enCurso={enCurso}
          alCerrar={panel.cerrar}
          alConfirmar={async () => {
            await cambiar(false)
            panel.cerrar()
          }}
        />
      ) : null}
    </>
  )
}

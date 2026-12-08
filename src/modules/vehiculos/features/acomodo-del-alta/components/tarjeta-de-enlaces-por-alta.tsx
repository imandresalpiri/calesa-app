'use client'

import { TarjetaEditable, ValoresDeLaTarjeta } from '@/shared/ui/tarjetas-de-ajustes'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { ENLACES_POR_ALTA_DE_FABRICA } from '../../../entities/enlaces-por-alta'
import { ModalDeEnlacesPorAltaDiferido } from './diferidos'

export const PANEL_DE_ENLACES_POR_ALTA = 'enlaces-por-alta'

type Props = { origenId: string; enlacesPorAlta: number; actualizadoEn: string }

// La tarjeta «Enlaces por alta» de la pestaña «Alta» (sólo en un origen de subasta): cuántos enlaces, VIN o lotes trae de una vez su alta de
// vehículo. Su «⋯» («Editar…») abre el modal (`?panel=enlaces-por-alta`). La pestaña entera exige `origenes.gestionar`.
export function TarjetaDeEnlacesPorAlta({ origenId, enlacesPorAlta, actualizadoEn }: Props) {
  const panel = usePanelPorUrl(PANEL_DE_ENLACES_POR_ALTA)
  const montar = useAbiertoAlgunaVez(panel.abierto)
  return (
    <>
      <TarjetaEditable
        titulo="Enlaces por alta"
        motivo={null}
        abrir={() => {
          panel.abrir()
        }}
      >
        <ValoresDeLaTarjeta
          filas={[
            {
              etiqueta: 'Por alta',
              valor:
                enlacesPorAlta === ENLACES_POR_ALTA_DE_FABRICA
                  ? `${ENLACES_POR_ALTA_DE_FABRICA} (de fábrica)`
                  : `Hasta ${enlacesPorAlta}, uno por línea`,
            },
          ]}
        />
      </TarjetaEditable>
      {montar ? (
        <ModalDeEnlacesPorAltaDiferido
          abierto={panel.abierto}
          alCerrar={panel.cerrar}
          origenId={origenId}
          guardado={enlacesPorAlta}
          actualizadoEn={actualizadoEn}
        />
      ) : null}
    </>
  )
}

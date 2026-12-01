'use client'

import { TarjetaEditable, ValoresDeLaTarjeta } from '@/shared/ui/tarjetas-de-ajustes'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import type { CampoActivoDeLaPestana } from '../campo-activo-de-la-pestana'
import { ModalDelCampoActivoDiferido } from './diferidos'

export const PANEL_DEL_CAMPO_ACTIVO = 'campo-activo'

type Props = CampoActivoDeLaPestana & { origenId: string }

// La tarjeta «Campo que abre activo» de la pestaña «Alta»: dónde queda el cursor al abrir el alta de vehículo de este origen. Su «⋯» («Editar…») abre
// el modal (`?panel=campo-activo`). Uno guardado que ya no está en el alta (un campo borrado o apagado) se dice como lo que pasa: abre en el de
// fábrica.
export function TarjetaDelCampoActivo({
  origenId,
  guardado,
  actualizadoEn,
  opciones,
  fabrica,
}: Props) {
  const panel = usePanelPorUrl(PANEL_DEL_CAMPO_ACTIVO)
  const montar = useAbiertoAlgunaVez(panel.abierto)
  const vigente = opciones.find((opcion) => opcion.clave === guardado)
  return (
    <>
      <TarjetaEditable
        titulo="Campo que abre activo"
        motivo={null}
        abrir={() => {
          panel.abrir()
        }}
      >
        <ValoresDeLaTarjeta
          filas={[{ etiqueta: 'Abre en', valor: vigente?.nombre ?? `De fábrica (${fabrica})` }]}
        />
      </TarjetaEditable>
      {montar ? (
        <ModalDelCampoActivoDiferido
          abierto={panel.abierto}
          alCerrar={panel.cerrar}
          origenId={origenId}
          guardado={guardado}
          actualizadoEn={actualizadoEn}
          opciones={opciones}
          fabrica={fabrica}
        />
      ) : null}
    </>
  )
}

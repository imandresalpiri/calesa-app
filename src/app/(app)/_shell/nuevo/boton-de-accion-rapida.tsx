'use client'

import { useAccionRapida } from '@/modules/equipo/shell.client'
import { accionRapidaEfectiva, PANEL_ACCION_RAPIDA } from '@/shared/lib/claves-de-nuevo'
import { Button } from '@/shared/ui/button'
import { MasAcciones } from '@/shared/ui/lista/mas-acciones'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { rotuloDeLaAccionRapida } from './accion-rapida'
import type { ClaveDeNuevo } from './catalogo'
import { ICONO_DE_NUEVO } from './iconos'
import { useIrAlDestino } from './use-ir-al-destino'

type Props = {
  // Lo que quien mira puede crear (`opcionesDeNuevo`), ya calculado en el servidor: sólo claves.
  opciones: readonly ClaveDeNuevo[]
  // Las acciones que el Modo Live esconde (vacío con el Live apagado).
  ocultasEnElLive: readonly ClaveDeNuevo[]
}

// La acción rápida (docs/GLOSARIO.md › «Acción rápida»): el botón de arriba del menú lateral, a lo ancho del menú, con el ícono y el verbo de la acción que eligió la
// persona (sin elegir o ya sin poder hacerla, la primera de «Nuevo»). Hace lo mismo que esa opción de «Nuevo» (`useIrAlDestino`). Su «⋯» lleva «Cambiar la acción
// rápida…» (`?panel=accion-rapida`). Plegado el menú queda el ícono (el verbo, en `title` y para el lector) y el «⋯» debajo. En el menú del celular, tocarlo cierra el menú
// (`data-cierra-el-menu`). Sus nombres accesibles («Acción rápida: Nuevo lead», «Opciones de la acción rápida») no empiezan por «Nuevo …», «Cambiar …» ni «Más acciones de …»: las pantallas
// que cuentan sus propios botones por ese nombre no los toman por suyos. Sin acción, o si el Live la esconde, no dibuja nada.
export function BotonDeAccionRapida({ opciones, ocultasEnElLive }: Props) {
  const { guardada } = useAccionRapida()
  const ir = useIrAlDestino()
  const cambiar = usePanelPorUrl(PANEL_ACCION_RAPIDA)
  const clave = accionRapidaEfectiva(opciones, guardada)
  if (clave === null || ocultasEnElLive.includes(clave)) {
    return null
  }
  const rotulo = rotuloDeLaAccionRapida(clave)
  const Icono = ICONO_DE_NUEVO[clave]

  return (
    <div
      data-accion-rapida={clave}
      className="mb-2 flex items-center gap-1 group-data-plegado/lateral:flex-col group-data-plegado/lateral:items-stretch"
    >
      <Button
        data-cierra-el-menu=""
        title={rotulo}
        aria-label={`Acción rápida: ${rotulo}`}
        className="h-(--fila) min-h-9 min-w-0 flex-1 justify-start gap-2.5 px-2.5 text-(length:--text-sm) group-data-plegado/lateral:justify-center group-data-plegado/lateral:px-0 [&_svg]:size-4"
        onClick={() => {
          ir(clave)
        }}
      >
        <Icono aria-hidden />
        <span className="truncate group-data-plegado/lateral:sr-only">{rotulo}</span>
      </Button>
      <div className="shrink-0 group-data-plegado/lateral:flex group-data-plegado/lateral:justify-center">
        <MasAcciones
          nombre="la acción rápida"
          rotulo="Opciones de la acción rápida"
          acciones={[
            {
              tipo: 'accion',
              clave: 'cambiar',
              etiqueta: 'Cambiar la acción rápida…',
              despuesDeCerrar: true,
              alElegir: () => {
                cambiar.abrir()
              },
            },
          ]}
        />
      </div>
    </div>
  )
}

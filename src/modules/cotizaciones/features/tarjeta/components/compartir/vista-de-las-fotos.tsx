'use client'

import { MOTIVO_COLLAGE_CORTO } from '../../../../entities/tarjeta/compartir/collage'
import type { useCompartirLaCotizacion } from '../../hooks/use-compartir-la-cotizacion'
import { AreaDeCompartir } from './area-de-compartir'
import { ControlesDelCollage } from './controles-del-collage'
import { GrillaDeFotos } from './grilla-de-fotos'
import { LaminaEnElArea } from './lamina-en-el-area'

type Fotos = ReturnType<typeof useCompartirLaCotizacion>['fotos']

const ALT_DEL_COLLAGE = 'Collage de las fotos del vehículo'

function ElCollage({ fotos }: { fotos: Fotos }) {
  const { collage, marcadas } = fotos
  return (
    <div className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto_auto]">
      <div className="relative grid min-h-0">
        {marcadas.cuantas < 2 ? (
          <p className="grid place-items-center p-4 text-center text-(length:--text-sm) text-(--color-ink-soft)">
            {MOTIVO_COLLAGE_CORTO}
          </p>
        ) : (
          <LaminaEnElArea lamina={collage.lamina} alt={() => ALT_DEL_COLLAGE} />
        )}
      </div>
      {/* Reservado: que aparezca el aviso no achica la vista previa. */}
      <p
        role="status"
        className="min-h-[1lh] px-2 text-(length:--text-sm) text-(--color-ink-faint)"
      >
        {collage.aviso}
      </p>
      <GrillaDeFotos
        enTira
        fotos={fotos.parte}
        orden={marcadas.orden}
        alAlternar={marcadas.alternar}
        alReintentar={fotos.reintentar}
      />
    </div>
  )
}

// «Fotos del vehículo» en el área: arriba, «Collage» y su formato; sin collage, la grilla para marcar (se desplaza por dentro); con collage, su
// vista previa con las marcadas en el orden en que se marcaron y, debajo, la tira de fotos con el número de cada marcada.
export function VistaDeLasFotos({ fotos }: { fotos: Fotos }) {
  const { collage, marcadas } = fotos
  return (
    <AreaDeCompartir>
      <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
        <ControlesDelCollage
          activo={collage.activo}
          alCambiar={collage.alCambiar}
          formato={collage.formato}
          alElegirFormato={collage.elegirFormato}
        />
        {collage.activo ? (
          <ElCollage fotos={fotos} />
        ) : (
          <div className="grid min-h-0 overflow-y-auto overscroll-contain">
            <GrillaDeFotos
              fotos={fotos.parte}
              orden={marcadas.orden}
              alAlternar={marcadas.alternar}
              alReintentar={fotos.reintentar}
            />
          </div>
        )}
      </div>
    </AreaDeCompartir>
  )
}

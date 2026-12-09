'use client'

import { useMemo } from 'react'
import type { CampoDeLayout, Categoria, OrigenResumen } from '@/modules/origenes/client'
import type { CampoDeFormulario as Campo } from '@/shared/lib/campos'
import { aplicarElAcomodo, type ModeloDelAcomodo } from '@/shared/lib/acomodo/modelo'
import { RejillaDelAlta } from '@/shared/ui/acomodo/rejilla-del-alta'
import { CampoDeFormulario } from '@/shared/ui/campos'
import { Skeleton } from '@/shared/ui/skeleton'
import { TRAER_DE_LA_SUBASTA, type CampoDelAlta } from '../../../entities/modelo-del-alta'
import { useControlesDelAlta } from '../hooks/use-controles-del-alta'
import { useFuentesDelPanel } from '../hooks/use-fuentes-del-panel'

// La forma del bloque de la subasta mientras se lee el acomodo: la etiqueta, el campo de una línea (la forma de 1 enlace por alta, la de fábrica: un
// origen con más salta al llegar, como uno con acomodo propio) y «Traer datos»; apagada, su aviso.
function EsqueletoDeLaSubasta({ apibara }: { apibara: boolean }) {
  return apibara ? (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        <Skeleton className="h-(--text-sm) w-48" />
        <Skeleton className="h-11 w-full md:h-9" />
      </div>
      <Skeleton className="h-11 w-28 md:h-8" />
    </div>
  ) : (
    <Skeleton className="h-14 w-full" />
  )
}

// Un control mientras se lee el acomodo: el mismo que dibuja el formulario, vacío e invisible (le da su alto: la línea de ayuda de un
// select sin opciones, los renglones de un texto largo), con el bloque del esqueleto encima.
function EsqueletoDeControl({ campo }: { campo: Campo }) {
  return (
    <div className="relative min-w-0">
      <div className="invisible" aria-hidden="true">
        <CampoDeFormulario
          campo={campo}
          valor={undefined}
          error={undefined}
          alCambiar={() => undefined}
          deshabilitado
        />
      </div>
      <Skeleton className="absolute inset-0" />
    </div>
  )
}

type Props = {
  modelo: ModeloDelAcomodo<CampoDelAlta>
  apibara: boolean
  origen: OrigenResumen
  campos: readonly CampoDeLayout[]
  categorias: readonly Categoria[]
  // Los controles que no se dibujan (en la edición, «Traer de la subasta»).
  ocultos?: readonly string[]
}

// El alta de vehículo mientras lee el acomodo de su origen: las tarjetas de fábrica en su lugar, con sus títulos y un bloque por control.
// Mide lo mismo que el formulario de fábrica (`ui.md` › «Sin saltos de interfaz»): un origen que no cambió el acomodo no salta al llegar.
export function EsqueletoDelAlta(props: Props) {
  const { modelo, apibara, origen, campos, categorias, ocultos } = props
  const tarjetas = useMemo(
    () => aplicarElAcomodo({ estado: 'fabrica' }, modelo, ocultos ? { ocultos } : {}),
    [modelo, ocultos],
  )
  const { fuentes } = useFuentesDelPanel({ origen, campos, categorias, vehiculo: null })
  const campoDe = useControlesDelAlta(fuentes)
  return (
    <div
      inert
      aria-busy="true"
      aria-label="Cargando el formulario"
      data-esqueleto-del-alta=""
      className="@container/alta grid min-w-0"
    >
      <RejillaDelAlta
        tarjetas={tarjetas}
        dibujarControl={(control) => {
          if (control.clave === TRAER_DE_LA_SUBASTA) {
            return <EsqueletoDeLaSubasta apibara={apibara} />
          }
          const campo = campoDe(control)
          return campo ? <EsqueletoDeControl campo={campo} /> : null
        }}
      />
    </div>
  )
}

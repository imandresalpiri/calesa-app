'use client'

import { useLayoutActivo } from '@/modules/origenes/client'
import { CabezaDeLaFichaCompleta } from './cabeza-de-la-ficha-completa'
import { DatosClaveDeLaFichaCompleta } from './datos-clave-de-la-ficha-completa'
import { ErrorDeLaFichaCompleta } from './error-de-la-ficha-completa'
import { EsqueletoDeDatosClave, EsqueletoDeLosGrupos } from './esqueleto-de-la-ficha-completa'
import { GruposDeLaFichaCompleta } from './grupos-de-la-ficha-completa'
import type { PropsDeLaFichaCompleta } from './modal-de-ficha-completa'

type Props = Omit<PropsDeLaFichaCompleta, 'abrirEnVehiculos'>

// El cuerpo de la ficha completa: arriba las fotos y lo clave, debajo todos los datos agrupados. El layout del origen (campos y datos clave) se lee al
// abrirse, así no viaja en el documento de ninguna pantalla: esqueleto del mismo tamaño mientras llega; si falla, el aviso ocupa todo el cuerpo.
export function CuerpoDeLaFichaCompleta({ vehiculo, origen, categorias, fase }: Props) {
  const { leido, reintentar } = useLayoutActivo(origen.id)
  if (leido.estado === 'error') {
    return <ErrorDeLaFichaCompleta alReintentar={reintentar} />
  }
  const layout = leido.estado === 'listo' ? leido.layout : null
  return (
    <div
      data-ficha-completa=""
      className="@container/ficha-completa grid min-w-0 content-start gap-6"
    >
      <CabezaDeLaFichaCompleta vehiculo={vehiculo} origen={origen} fase={fase}>
        {layout ? (
          <DatosClaveDeLaFichaCompleta
            vehiculo={vehiculo}
            origen={origen}
            categorias={categorias}
            layout={layout}
          />
        ) : (
          <EsqueletoDeDatosClave />
        )}
      </CabezaDeLaFichaCompleta>
      {layout ? (
        <GruposDeLaFichaCompleta
          vehiculo={vehiculo}
          origen={origen}
          categorias={categorias}
          campos={layout.campos}
        />
      ) : (
        <EsqueletoDeLosGrupos />
      )}
    </div>
  )
}

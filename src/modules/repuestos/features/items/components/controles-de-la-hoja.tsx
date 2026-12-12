import type { useVistaDeItems } from '../hooks/use-vista-de-items'
import type { useVistaDeLaHoja } from '../hooks/use-vista-de-la-hoja'
import { AvisoDeCerrado, AvisoDeConflictoDeLaHoja, AvisoSinConexion } from './avisos-de-la-hoja'
import { BarraDeItems } from './barra-de-items'
import { PastillasDeEstado } from './pastillas-de-estado'

// Los avisos de arriba de la lista: proyecto cerrado, sin conexión y conflicto de otra persona.
export function AvisosDeArriba({
  cerrado,
  sinConexion,
  conflicto,
  alRecargar,
}: {
  cerrado: boolean
  sinConexion: boolean
  conflicto: string | null
  alRecargar: () => void
}) {
  return (
    <>
      {cerrado ? <AvisoDeCerrado /> : null}
      {sinConexion ? <AvisoSinConexion /> : null}
      {conflicto === null ? null : (
        <AvisoDeConflictoDeLaHoja mensaje={conflicto} alRecargar={alRecargar} />
      )}
    </>
  )
}

type Vista = ReturnType<typeof useVistaDeLaHoja>

// Las pastillas de estado y la barra (búsqueda, filtros, orden y vista) de arriba de la lista.
export function ControlesDeLaHoja({
  vista,
  forma,
  total,
  hayMas,
  alAgregar,
}: {
  vista: Vista
  forma: ReturnType<typeof useVistaDeItems>
  total: number
  hayMas: boolean
  alAgregar: (() => void) | null
}) {
  const { filtroDeUrl } = vista
  return (
    <>
      <PastillasDeEstado
        pastillas={vista.pastillas}
        elegida={vista.filtro.fase}
        total={total}
        hayMas={hayMas}
        alElegir={(clave) => {
          filtroDeUrl.cambiar('fase', clave)
        }}
      />
      <BarraDeItems
        filtro={vista.filtro}
        opciones={vista.opciones}
        cuantas={vista.visibles.length}
        total={total}
        hayMas={hayMas}
        alCambiar={filtroDeUrl.cambiar}
        alAlternarSinPrecio={filtroDeUrl.alternarSinPrecio}
        alLimpiar={filtroDeUrl.limpiar}
        alAgregar={alAgregar}
        orden={vista.orden}
        alCambiarOrden={vista.cambiarOrden}
        vista={forma.vista}
        alCambiarVista={forma.cambiar}
      />
    </>
  )
}

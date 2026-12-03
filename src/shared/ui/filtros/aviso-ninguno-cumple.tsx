import { Aviso } from '../aviso'

// Arriba de una lista que ordena por sus filtros cuando ninguno los cumple: no es un vacío (debajo está el resto). `femenino`: las filas son cotizaciones.
export function AvisoNingunoCumple({ femenino }: { femenino?: true }) {
  return <Aviso>{femenino ? 'Ninguna' : 'Ninguno'} cumple los filtros</Aviso>
}

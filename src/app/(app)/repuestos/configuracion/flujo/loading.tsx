import { EsqueletoDeLaPestana } from '../esqueleto-de-la-pestana'
import { RotuloDelFlujo } from './rotulo-del-flujo'

export default function CargandoElFlujoDeRepuestos() {
  return (
    <>
      <RotuloDelFlujo />
      <EsqueletoDeLaPestana
        etiqueta="Cargando el flujo de los proyectos sin vehículo"
        bloques={2}
      />
    </>
  )
}

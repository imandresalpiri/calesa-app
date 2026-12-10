import { PortadaDelVehiculo } from '@/modules/vehiculos/pantallas/unidad-de-logistica'
import { vehiculoDeLaUnidad } from './vehiculo-de-la-unidad'

// La portada de la cabecera de la unidad: una fila por su PK, tras su `Suspense` (la cabecera no espera por ella). Si no se lee, la cabecera sigue sin foto.
export async function FotoDeLaUnidad({ id }: { id: string }) {
  const vehiculo = await vehiculoDeLaUnidad(id)
  if (!vehiculo) return null
  return <PortadaDelVehiculo portadaRuta={vehiculo.portadaRuta} />
}

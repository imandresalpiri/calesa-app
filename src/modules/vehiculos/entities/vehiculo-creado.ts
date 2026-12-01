// «Vehículo creado» (docs/GLOSARIO.md › «Vehículo creado»): lo que sigue a crear un vehículo desde el alta, de menor a mayor. «Cotizar este vehículo»
// sólo si la persona puede cotizar en ese origen (la página arma `paraCotizar`); «Ver la ficha» es la principal. «Crear otro vehículo» va aparte
// (`ModalDeCreado`). Puras.
import { RUTAS } from '@/shared/lib/rutas'
import { rutaParaCotizar, type ParaCotizar } from './ruta-para-cotizar'

export type SalidaDelCreado = { etiqueta: string; href: string; marca: string }

export function salidasDelCreado(
  vehiculoId: string,
  paraCotizar: ParaCotizar | null,
): SalidaDelCreado[] {
  const ficha = {
    etiqueta: 'Ver la ficha',
    href: `${RUTAS.vehiculos}/${encodeURIComponent(vehiculoId)}`,
    marca: 'ficha',
  }
  if (paraCotizar === null) return [ficha]
  return [
    {
      etiqueta: 'Cotizar este vehículo',
      href: rutaParaCotizar(paraCotizar, vehiculoId),
      marca: 'cotizar',
    },
    ficha,
  ]
}

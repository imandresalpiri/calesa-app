// «Vehículo creado» (docs/GLOSARIO.md › «Vehículo creado»): lo que sigue a crear un vehículo desde el alta, de menor a mayor. «Cotizar este vehículo»
// sólo si la persona puede cotizar en ese origen (la página arma `paraCotizar`); «Ver la ficha» es la principal. «Crear otro vehículo» va aparte
// (`ModalDeCreado`). Puras.
import { RUTAS } from '@/shared/lib/rutas'
import { rutaParaCotizar, type ParaCotizar } from './ruta-para-cotizar'

// `?panel=vehiculo-creado&para=<id>`: «Vehículo creado» reemplaza la entrada del alta («atrás» vuelve a donde se estaba). Comparte `?panel=` con el
// alta (`nuevo`): no es un modal sobre otro.
export const PANEL_VEHICULO_CREADO = 'vehiculo-creado'
export const CLAVE_DEL_VEHICULO_CREADO = 'para'

const FORMA_DE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// El id del vehículo de «Vehículo creado» si la URL lo abre (`panel` es el suyo y `para` tiene forma de id); si no, nulo.
export function vehiculoCreadoDeLaUrl(
  panel: string | null | undefined,
  para: string | null | undefined,
): string | null {
  return panel === PANEL_VEHICULO_CREADO && typeof para === 'string' && FORMA_DE_ID.test(para)
    ? para
    : null
}

// Lo que «Vehículo creado» dibuja: lo sabe el alta al guardar o, tras recargar, lo lee el servidor.
export type VehiculoCreado = { id: string; titulo: string; numero: number | null }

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

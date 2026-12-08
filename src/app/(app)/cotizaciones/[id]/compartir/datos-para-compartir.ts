import {
  enlaceParaCompartir,
  tituloDeLaCotizacion,
  type AsesorDeLaTarjeta,
  type DatosParaCompartir,
  type EncimaParaCompartir,
  type SituacionParaCompartir,
  type VehiculoParaCompartir,
} from '@/modules/cotizaciones'
import { zonaDelPatioDe, type Vehiculo } from '@/modules/vehiculos'

type Subasta = { subastaEn: string | null; subastaFinEn: string | null }

// El instante como ISO de `Date` (la base puede mandarlo con microsegundos o con `+00:00`): lo que pide el esquema. Uno que no se lee es ninguno.
function isoONulo(texto: string | null): string | null {
  if (texto === null) return null
  const ms = Date.parse(texto)
  return Number.isNaN(ms) ? null : new Date(ms).toISOString()
}

// El título que se muestra: el de la cotización o, sin cotización, el del vehículo; sin ninguno, «Cotización n.º N».
function tituloParaCompartir(
  cotizacion: { numero: number; titulo: string | null } | null,
  vehiculo: Vehiculo | null,
): DatosParaCompartir['titulo'] {
  if (cotizacion === null) {
    return vehiculo === null
      ? { texto: 'Cotización n.º 0', fuente: 'numero' }
      : { texto: vehiculo.titulo, fuente: 'vehiculo' }
  }
  return (
    tituloDeLaCotizacion({
      titulo: cotizacion.titulo,
      vehiculo: vehiculo?.titulo ?? null,
      numero: cotizacion.numero,
    }) ?? { texto: `Cotización n.º ${String(cotizacion.numero)}`, fuente: 'numero' }
  )
}

function vehiculoParaCompartir(
  vehiculo: Vehiculo,
  subasta: Subasta | null,
  puedeAgregarFotos: boolean,
): VehiculoParaCompartir {
  return {
    id: vehiculo.id,
    titulo: vehiculo.titulo,
    lote: vehiculo.lote,
    anio: vehiculo.anio,
    kilometraje: vehiculo.kilometraje,
    vin: vehiculo.vin,
    enlace: enlaceParaCompartir(vehiculo.urlOrigen),
    cierre: isoONulo(subasta?.subastaFinEn ?? subasta?.subastaEn ?? null),
    zonaDelPatio: zonaDelPatioDe(vehiculo),
    hayFotos: vehiculo.portadaRuta !== null,
    puedeAgregarFotos,
  }
}

// Lo que el panel «Compartir» recibe, armado con lo que la ruta leyó (puro): el título que se muestra, el autor, el asesor (quien comparte, sin su foto), el vehículo (si quien pide lo ve, con la zona de su
// patio y el cierre de su subasta), las cifras de la tarjeta de lo guardado, la zona y el locale de la empresa, en qué vista abre y el «+» de cotizar encima.
export function datosParaCompartir({
  cotizacion,
  vehiculo,
  subasta,
  autor,
  asesor,
  cifras,
  ajustes,
  situacion,
  vistaPorDefecto,
  puedeAgregarFotos = false,
  encima = null,
}: {
  // Nula en «Compartir» de un vehículo sin cotización: el título es el del vehículo y el número, 0.
  cotizacion: { numero: number; titulo: string | null } | null
  vehiculo: Vehiculo | null
  subasta: Subasta | null
  autor: string | null
  asesor: AsesorDeLaTarjeta | null
  cifras: Pick<DatosParaCompartir, 'conceptos' | 'total' | 'modo'>
  ajustes: { zonaHoraria: string; locale: string }
  situacion: SituacionParaCompartir
  vistaPorDefecto: DatosParaCompartir['vistaPorDefecto']
  // Sólo lo calcula «Compartir» de un vehículo (el panel de una cotización no ofrece «Agregar fotos»).
  puedeAgregarFotos?: boolean
  // Sólo de una cotización (`encimaParaCompartir(hoja)`); un vehículo sin ninguna no ofrece el «+».
  encima?: EncimaParaCompartir | null
}): DatosParaCompartir {
  return {
    numero: cotizacion?.numero ?? 0,
    titulo: tituloParaCompartir(cotizacion, vehiculo),
    autor,
    asesor:
      asesor === null
        ? null
        : { nombre: asesor.nombre, cargo: asesor.cargo, telefono: asesor.telefono },
    vehiculo:
      vehiculo === null ? null : vehiculoParaCompartir(vehiculo, subasta, puedeAgregarFotos),
    ...cifras,
    zonaDeLaEmpresa: ajustes.zonaHoraria,
    locale: ajustes.locale,
    situacion,
    vistaPorDefecto,
    encima,
  }
}

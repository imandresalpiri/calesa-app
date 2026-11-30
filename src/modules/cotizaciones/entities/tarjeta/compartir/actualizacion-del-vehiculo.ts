// La línea «Actualizado…» de «Compartir la cotización»: cuándo se actualizaron los datos del vehículo. Con una fuente de afuera (apibara en un
// origen de subasta), «Actualizado hace 5 minutos» en el último día y «Actualizado el 11 oct 2026» antes; sin ella, «Datos del 11 oct 2026»
// (la última edición del vehículo). Y el nombre del ícono «Actualizar datos del vehículo», que dice cuándo fue la última.
import { fechaRelativa, formatearFecha } from '@/shared/lib/fechas'
import { MOTIVO_SIN_RED } from './motivos-del-boton'

const UN_DIA = 24 * 60 * 60 * 1000

export const ACTUALIZAR_DATOS_DEL_VEHICULO = 'Actualizar datos del vehículo'

// «Hace 5 minutos» en el último día; antes, la fecha.
function cuando(fecha: string, ahora: Date, zona: string): { relativa: boolean; texto: string } {
  const hace = ahora.getTime() - Date.parse(fecha)
  return hace >= 0 && hace < UN_DIA
    ? { relativa: true, texto: fechaRelativa(fecha, { zona, ahora }) }
    : { relativa: false, texto: formatearFecha(fecha, { zona }) }
}

export function textoDeLaActualizacion({
  fecha,
  conFuente,
  ahora,
  zona,
}: {
  fecha: string
  conFuente: boolean
  ahora: Date
  zona: string
}): string {
  if (!conFuente) {
    return `Datos del ${formatearFecha(fecha, { zona })}`
  }
  const { relativa, texto } = cuando(fecha, ahora, zona)
  return relativa ? `Actualizado ${texto}` : `Actualizado el ${texto}`
}

// El nombre del ícono (su `aria-label` y su `title`): «Actualizar datos del vehículo · Última: hace 2 horas». Sin conexión dice por qué está
// apagado; sin fecha, sólo el nombre.
export function tituloDeActualizarElVehiculo({
  fecha,
  ahora,
  zona,
  enLinea,
}: {
  fecha: string | null
  ahora: Date
  zona: string
  enLinea: boolean
}): string {
  if (!enLinea) {
    return `${ACTUALIZAR_DATOS_DEL_VEHICULO} · ${MOTIVO_SIN_RED}`
  }
  return fecha === null
    ? ACTUALIZAR_DATOS_DEL_VEHICULO
    : `${ACTUALIZAR_DATOS_DEL_VEHICULO} · Última: ${cuando(fecha, ahora, zona).texto}`
}

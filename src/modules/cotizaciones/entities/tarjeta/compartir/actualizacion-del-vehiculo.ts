// La línea «Actualizado…» de «Compartir la cotización»: cuándo se actualizaron los datos del vehículo. Con una fuente de afuera (apibara en un
// origen de subasta), «Actualizado hace 5 minutos» en el último día y «Actualizado el 11 oct 2026» antes; sin ella, «Datos del 11 oct 2026»
// (la última edición del vehículo).
import { fechaRelativa, formatearFecha } from '@/shared/lib/fechas'

const UN_DIA = 24 * 60 * 60 * 1000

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
  const hace = ahora.getTime() - Date.parse(fecha)
  return hace >= 0 && hace < UN_DIA
    ? `Actualizado ${fechaRelativa(fecha, { zona, ahora })}`
    : `Actualizado el ${formatearFecha(fecha, { zona })}`
}

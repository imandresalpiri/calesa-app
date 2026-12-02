// Los datos de prueba con que el lienzo del editor del acomodo dibuja cada campo configurable (de un lead o de un vehículo): un valor que su control
// muestra lleno, para ver cuánto ocupa. Nunca se guarda ni viaja al alta. Nada de React.
import type { OpcionDeCampo, TipoDeCampo, ValorDeFormulario } from '@/shared/lib/campos'

const TEXTO_DE_MUESTRA: Readonly<Partial<Record<TipoDeCampo, string>>> = {
  texto: 'Texto de ejemplo',
  texto_largo: 'Un texto de ejemplo en varias líneas para ver cuánto ocupa.',
  numero: '12',
  moneda: '1500',
  fecha: '2026-03-14',
  fecha_hora: '2026-03-14T10:30',
  url: 'https://ejemplo.com',
  correo: 'nombre@ejemplo.com',
  documento: '1234567',
  vin: '1HGCM82633A004352',
  lote: '41234567',
}

export function valorDeMuestra(campo: {
  tipo: TipoDeCampo
  opciones: readonly OpcionDeCampo[]
}): ValorDeFormulario {
  const primera = campo.opciones[0]?.clave
  if (campo.tipo === 'booleano') return true
  if (campo.tipo === 'opcion') return primera ?? ''
  if (campo.tipo === 'multi_opcion') return primera === undefined ? [] : [primera]
  return TEXTO_DE_MUESTRA[campo.tipo] ?? ''
}

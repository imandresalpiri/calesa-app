// Los efectos de la final (glosario: «Efectos de la final»): lo que hará marcar o quitar la final, dicho en frases antes de confirmar y en el aviso de lo hecho. Los
// lee `cotizacion_final_efectos()`, que sólo informa: quien decide es la base al confirmar. Nada de React ni de Supabase.
import { conteoEnFrase } from '@/shared/lib/conteo'

import { numeroDeComprobante } from '../numero-de-comprobante'
import type { FinalQuitada } from './quitar'

type Comunes = {
  origenId: string
  // El lead y el vehículo con que quedaría: los suyos o los elegidos que quien mira puede usar.
  leadId: string | null
  vehiculoId: string | null
  // Marcar: las que irían a la papelera. Quitar: las que volverían de ella. Acotado, con si había más.
  preventas: number
  hayMas: boolean
}

export type EfectosDeMarcar = Comunes & {
  clase: 'preventa'
  leadACliente: boolean
  // Otra cotización del vehículo tiene un comprobante vigente: marcar se rechaza hasta anularlo.
  otraConComprobante: boolean
}

export type EfectosDeQuitar = Comunes & {
  clase: 'final'
  leadAProspecto: boolean
  comprobante: { serie: string; numero: number } | null
  // El número de la cotización que volvería a ser la aprobada.
  aprobada: number | null
  // Una final marcada antes de que se anotara lo que se deshace: ni las preventas ni el lead vuelven solos.
  sinAnotacion: boolean
}

export type EfectosDeLaFinal = EfectosDeMarcar | EfectosDeQuitar

// Cómo se llaman el lead y el vehículo, si quien mira los ve (los une `src/app`).
export type NombresDeLosEfectos = { lead: string | null; vehiculo: string | null }

export type EfectosConNombres<E extends EfectosDeLaFinal = EfectosDeLaFinal> = E & {
  nombres: NombresDeLosEfectos
}

export const AVISO_DE_OTRA_CON_COMPROBANTE =
  'La final actual tiene un comprobante vigente: anúlalo antes de marcar otra final.'

export const AVISO_DE_UNA_FINAL_DE_ANTES =
  'Era una final de antes: revisa la papelera por las preventas que se fueron al marcarla.'

const cantidad = (n: number, hayMas: boolean) => conteoEnFrase({ n, hayMas })

function fraseDeLasQueSeVan(n: number, hayMas: boolean): string | null {
  if (n === 0) {
    return null
  }
  if (n === 1 && !hayMas) {
    return 'La otra preventa de este vehículo va a la papelera (vuelve si quitas la final).'
  }
  const cuantas = hayMas ? `Más de ${String(n)}` : `Las ${String(n)}`
  return `${cuantas} preventas de este vehículo van a la papelera (vuelven si quitas la final).`
}

// Qué pasará al marcarla, en frases. Lo que no se sabe todavía (sin lead o sin vehículo elegidos) no se nombra.
export function frasesDeMarcar(efectos: EfectosConNombres<EfectosDeMarcar>): string[] {
  const { nombres, leadId, vehiculoId, preventas, hayMas, leadACliente } = efectos
  const lead = nombres.lead ?? 'su lead'
  const vehiculo = vehiculoId === null ? 'su vehículo' : (nombres.vehiculo ?? 'su vehículo')
  return [
    `Queda como la final y la aprobada de ${vehiculo}.`,
    fraseDeLasQueSeVan(preventas, hayMas),
    leadId === null ? null : `El vehículo queda vinculado a ${lead}.`,
    leadACliente ? `${nombres.lead ?? 'El lead'} pasa a ser cliente.` : null,
  ].filter((frase) => frase !== null)
}

// Qué se deshace al quitarla, en frases.
export function frasesDeQuitar(efectos: EfectosConNombres<EfectosDeQuitar>): string[] {
  const { nombres, preventas, hayMas, leadAProspecto, comprobante, aprobada, sinAnotacion } =
    efectos
  const vuelven =
    preventas === 0
      ? null
      : preventas === 1 && !hayMas
        ? 'Vuelve 1 preventa de la papelera.'
        : `Vuelven ${cantidad(preventas, hayMas)} preventas de la papelera.`
  return [
    'Vuelve a preventa.',
    vuelven,
    leadAProspecto ? `${nombres.lead ?? 'El lead'} vuelve a prospecto.` : null,
    comprobante === null
      ? null
      : `Se anula el comprobante ${numeroDeComprobante(comprobante.serie, comprobante.numero)}.`,
    aprobada === null ? null : `La aprobada vuelve a #${String(aprobada)}.`,
    sinAnotacion ? AVISO_DE_UNA_FINAL_DE_ANTES : null,
  ].filter((frase) => frase !== null)
}

export const mensajeDeMarcada = (numero: number) =>
  `Marcaste la n.º ${String(numero)} como final. Si el vehículo tenía otras, están en tu papelera.`

// Lo que hizo la base al quitarla, y si conviene ofrecer «Ver la papelera» (algo quedó allí).
export function avisoDeQuitada(
  numero: number,
  hecho: FinalQuitada,
): { mensaje: string; verLaPapelera: boolean } {
  const { restauradas, noRestauradas, comprobanteAnulado, sinAnotacion } = hecho
  const mensaje = [
    `Le quitaste la final a la n.º ${String(numero)}.`,
    restauradas === 0
      ? null
      : restauradas === 1
        ? 'Volvió 1 preventa de la papelera.'
        : `Volvieron ${String(restauradas)} preventas de la papelera.`,
    noRestauradas === 0
      ? null
      : noRestauradas === 1
        ? '1 sigue en la papelera.'
        : `${String(noRestauradas)} siguen en la papelera.`,
    comprobanteAnulado === null
      ? null
      : `Se anuló el comprobante ${numeroDeComprobante(comprobanteAnulado.serie, comprobanteAnulado.numero)}.`,
    sinAnotacion ? AVISO_DE_UNA_FINAL_DE_ANTES : null,
  ]
    .filter((parte) => parte !== null)
    .join(' ')
  return { mensaje, verLaPapelera: noRestauradas > 0 || sinAnotacion }
}

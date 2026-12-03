// El filtro «Último seguimiento» del listado de leads: hace cuánto fue el último seguimiento del lead (`ultimo_seguimiento_en`, público y de cualquiera). Relativo al
// reloj del servidor, para que una vista guardada no envejezca. Un lead sin ningún seguimiento no cumple ninguna opción: para ésos está «Sin seguimiento».
import type { DefFiltro, ValoresDeFiltros } from '@/shared/lib/filtros'
import { SECCION_DATOS } from './filtros-de-marcas'

// La clave en la URL (`?ultimo_seguimiento=7d`).
export const FILTRO_ULTIMO_SEGUIMIENTO = 'ultimo_seguimiento'

const CUALQUIERA = 'cualquiera'
const MS_POR_DIA = 86_400_000

// `dentro`: en los últimos N días; si no, hace más de N.
const PLAZOS: Readonly<Record<string, { etiqueta: string; dias: number; dentro: boolean }>> = {
  '7d': { etiqueta: 'Últimos 7 días', dias: 7, dentro: true },
  '30d': { etiqueta: 'Últimos 30 días', dias: 30, dentro: true },
  mas_de_30d: { etiqueta: 'Hace más de 30 días', dias: 30, dentro: false },
}

export const DEF_ULTIMO_SEGUIMIENTO: DefFiltro = {
  tipo: 'eleccion',
  clave: FILTRO_ULTIMO_SEGUIMIENTO,
  etiqueta: 'Último seguimiento',
  seccion: SECCION_DATOS,
  porDefecto: CUALQUIERA,
  opciones: [
    { valor: CUALQUIERA, etiqueta: 'Cualquiera' },
    ...Object.entries(PLAZOS).map(([valor, { etiqueta }]) => ({ valor, etiqueta })),
  ],
}

// Desde ese instante (inclusive) o antes de él: sólo uno de los dos.
export type CondicionDeUltimoSeguimiento =
  { tipo: 'ultimo_seguimiento'; desde: string } | { tipo: 'ultimo_seguimiento'; antesDe: string }

export function condicionesDeUltimoSeguimiento(
  valores: ValoresDeFiltros,
  ahora: string,
): CondicionDeUltimoSeguimiento[] {
  const valor = valores.porClave[FILTRO_ULTIMO_SEGUIMIENTO]
  const plazo = valor?.tipo === 'eleccion' ? PLAZOS[valor.valor] : undefined
  if (plazo === undefined) {
    return []
  }
  const borde = new Date(Date.parse(ahora) - plazo.dias * MS_POR_DIA).toISOString()
  return [
    plazo.dentro
      ? { tipo: 'ultimo_seguimiento', desde: borde }
      : { tipo: 'ultimo_seguimiento', antesDe: borde },
  ]
}

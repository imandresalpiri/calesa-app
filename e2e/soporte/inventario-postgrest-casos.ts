import type { Condicion } from '../../src/modules/vehiculos/entities/filtros'
import { ANTES_DE, ATRIBUTO, type TerrenoPostgrest } from './inventario-postgrest'
import { casosDeSituacion, casosDeSubasta } from './inventario-situacion-casos'

// Los casos de `vehiculos-inventario-postgrest.spec.ts`: cada `Condicion` del inventario, sola y combinada, sobre el origen de Corea o el de subasta.
export type Caso = { nombre: string; origen: 'corea' | 'subasta'; condiciones: Condicion[] }

export const SIN_FILTROS = 'sin filtros'
const { numero, texto, fecha, lista, llave, opcion } = ATRIBUTO

// Cada `Condicion` con su forma de TS, en una línea.
const buscar = (uno: string): Condicion => ({ tipo: 'busqueda', texto: uno })
const en = (
  columna: 'fase_id' | 'categoria_id',
  valores: string[],
  incluirNulo = false,
): Condicion => ({
  tipo: 'columna_en',
  columna,
  valores,
  incluirNulo,
})
const anio = (min: number | null, max: number | null): Condicion => ({
  tipo: 'columna_rango',
  columna: 'anio',
  min,
  max,
})
const vitrina = (valor: boolean, fases: string[]): Condicion => ({
  tipo: 'en_vitrina',
  valor,
  fases,
})
const contiene = (...alternativas: Record<string, string | boolean | string[]>[]): Condicion => ({
  tipo: 'atributos_contienen',
  alternativas,
})
const entre = (min: number | null, max: number | null): Condicion => ({
  tipo: 'atributo_rango_numero',
  clave: numero,
  min,
  max,
})
const fechas = (desde: string | null, antesDe: string | null): Condicion => ({
  tipo: 'atributo_rango_texto',
  clave: fecha,
  desde,
  antesDe,
})
const conTexto = (uno: string): Condicion => ({ tipo: 'atributo_texto', clave: texto, texto: uno })
const enCorea = (nombre: string, ...condiciones: Condicion[]): Caso => ({
  nombre,
  origen: 'corea',
  condiciones,
})
const enSubasta = (nombre: string, ...condiciones: Condicion[]): Caso => ({
  nombre,
  origen: 'subasta',
  condiciones,
})

// «Vacíos» que darían nada para cualquiera (`valores` vacío sin el nulo, la vitrina «sí» sin fases) no discriminan: no están.
export function casosDe({ fases, categorias, hasta }: TerrenoPostgrest): Caso[] {
  const { publica, interna } = fases
  const busquedas = [
    'toyota',
    '50%',
    'a_b',
    'x*y',
    '\\',
    '"comillas"',
    'coma, y',
    '(paréntesis)',
    'ÑANDÚ',
    'jtdbr',
    // Sólo coincide por el lote (`lote(1)`): ata `lote` en la búsqueda y los paréntesis dentro del `or()` de PostgREST.
    'lote(',
  ]
  return [
    enCorea(SIN_FILTROS),
    enSubasta(`${SIN_FILTROS} (subasta)`),
    ...busquedas.map((uno) => enCorea(`búsqueda «${uno}»`, buscar(uno))),
    enCorea('fase: la que publica', en('fase_id', [publica])),
    enCorea('fase: la interna o sin fase', en('fase_id', [interna], true)),
    enCorea('fase: sólo sin fase', en('fase_id', [], true)),
    enCorea('categoría: una', en('categoria_id', [categorias.a])),
    enCorea('categoría: las dos', en('categoria_id', [categorias.a, categorias.b])),
    enCorea('año desde 2018', anio(2018, null)),
    enCorea('año hasta 2015', anio(null, 2015)),
    enCorea('año 2015 a 2020', anio(2015, 2020)),
    enCorea('en vitrina', vitrina(true, [publica])),
    enCorea('no en vitrina', vitrina(false, [publica])),
    enCorea('no en vitrina, dos fases', vitrina(false, [publica, interna])),
    enCorea('no en vitrina sin fases, y «toyota»', vitrina(false, []), buscar('toyota')),
    enSubasta('se limpiará pronto', { tipo: 'por_limpiar', valor: true, hasta }),
    enSubasta('no se limpiará pronto', { tipo: 'por_limpiar', valor: false, hasta }),
    enSubasta('situación: sin las no ganadas', {
      tipo: 'situacion_fuera_de',
      valores: ['no_ganada'],
    }),
    enSubasta('situación: fuera de sin resolver y no ganada', {
      tipo: 'situacion_fuera_de',
      valores: ['sin_resolver', 'no_ganada'],
    }),
    ...casosDeSituacion(fases),
    ...casosDeSubasta(fases),
    enCorea('opción: una', contiene({ [opcion]: 'nafta' })),
    enCorea('opción: varias', contiene({ [opcion]: 'nafta' }, { [opcion]: 'diesel' })),
    enCorea('multi_opcion', contiene({ [lista]: ['rojo'] })),
    enCorea('booleano', contiene({ [llave]: true })),
    enCorea('opción del layout', contiene({ transmision: 'automatica' })),
    enCorea('alternativas vacías, y año desde 2018', contiene(), anio(2018, null)),
    enCorea('número 5 a 50', entre(5, 50)),
    enCorea('número desde 5', entre(5, null)),
    enCorea('número hasta 10', entre(null, 10)),
    enCorea('fecha en marzo', fechas('2026-03-01', ANTES_DE)),
    enCorea('fecha antes de abril', fechas(null, ANTES_DE)),
    enCorea('fecha desde el 15', fechas('2026-03-15', null)),
    ...['a_b', '%', 'ñ', '42', 'x*y'].map((uno) => enCorea(`texto «${uno}»`, conTexto(uno))),
    enCorea(
      'búsqueda, fase y año',
      buscar('toyota'),
      en('fase_id', [publica], true),
      anio(2010, null),
    ),
    enCorea(
      'vitrina, opciones y número',
      vitrina(false, [publica]),
      contiene({ [opcion]: 'nafta' }, { [opcion]: 'diesel' }),
      entre(0, 100),
    ),
    enCorea(
      'texto, fecha y categorías',
      conTexto('a'),
      fechas('2026-01-01', null),
      en('categoria_id', [categorias.a, categorias.b]),
    ),
  ]
}

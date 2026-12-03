// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { definicionSql } from '../../../../../scripts/lib/definicion-sql'
import type { Condicion } from '../../entities/filtros'

// El contrato entre las condiciones de la app y las de la base (C4 del 4.16-2b): un tipo de `Condicion` que la base no conoce haría
// que la base rechace los filtros y la pantalla leyera siempre por la tabla, sin que nada falle (la vuelta lo esconde).
// `satisfies Record<…>` rompe el `typecheck` si se suma un tipo y no está acá; las dos pruebas piden que la lista sea la de los
// `when '<tipo>' then` de la definición vigente de cada función SQL.
const TIPOS = {
  busqueda: true,
  columna_en: true,
  columna_rango: true,
  en_vitrina: true,
  por_limpiar: true,
  atributos_contienen: true,
  atributo_rango_numero: true,
  atributo_rango_texto: true,
  atributo_texto: true,
  situacion_fuera_de: true,
  situacion_en: true,
  cierre_entre: true,
} satisfies Record<Condicion['tipo'], true>

// Los tipos de los `when '<tipo>' then` de un trozo de la definición de la base: desde `desde` hasta `hasta` (el final, si no hay).
function tiposDe(sql: string, desde: string, hasta?: string): string[] {
  const inicio = sql.lastIndexOf(desde)
  expect(inicio, `no hay «${desde}»`).toBeGreaterThanOrEqual(0)
  const fin = hasta === undefined ? sql.length : sql.indexOf(hasta, inicio)
  expect(fin, `no hay «${hasta ?? ''}»`).toBeGreaterThan(inicio)
  return [...sql.slice(inicio, fin).matchAll(/when '([a-z_]+)' then/g)].map((m) => m[1] ?? '')
}

describe('las condiciones de la app y las de la base', () => {
  const esperados = Object.keys(TIPOS).sort()

  it('_vehiculos_inventario_validar acepta los mismos tipos que Condicion', () => {
    expect(
      tiposDe(
        definicionSql('_vehiculos_inventario_validar').texto,
        'v_ok := case v_t',
        'else false end',
      ).sort(),
    ).toEqual(esperados)
  })

  it('_vehiculos_inventario_condicion arma los mismos tipos que Condicion', () => {
    expect(
      tiposDe(
        definicionSql('_vehiculos_inventario_condicion').texto,
        'case p_tipo\n    when',
      ).sort(),
    ).toEqual(esperados)
  })
})

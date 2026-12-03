// @vitest-environment node
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { definicionSql, tablaSql } from '../../../scripts/lib/definicion-sql'
import { esClaveDeNivel, esClavePermiso, nivelDeClave } from './permisos'

// Lo que la base exige de una clave de nivel, leído de su definición vigente (no copiado): el check de la tabla y la regla de la clave de un permiso.
function reglaDe(tabla: string, restriccion: string): RegExp {
  const sql = tablaSql(tabla).texto
  const texto = new RegExp(
    `CONSTRAINT "?${restriccion}"? CHECK \\(\\("?clave"? ~ '([^']+)'`,
    'i',
  ).exec(sql)?.[1]
  return new RegExp(texto ?? '(no se leyó)')
}
const checkDeLaTabla = reglaDe('cotizaciones_niveles', 'cotizaciones_niveles_clave_check')
const reglaDeUnPermiso = reglaDe('permisos', 'permisos_clave_check')

const NOMBRES_DIFICILES = [
  'Gerencia',
  'Costos',
  'Ñandú Ción 2',
  '2024 Costos',
  '  Dirección   general  ',
  'ÁÉÍÓÚ üñ',
  'a-b',
  'Muy largo '.repeat(4).trim(),
  'x'.repeat(40),
  'Compras & Ventas (internas)',
  '___guiones___',
  '99',
  'ab',
]

// La base es la fuente de las claves de nivel: la misma función SQL (`_nivel_clave()`), los mismos nombres difíciles, y todo lo que
// devuelve tiene que pasar lo mismo que la base le exige y el patrón de TS.
describe('contra _nivel_clave() de la base', () => {
  let db: PGlite

  beforeAll(async () => {
    db = new PGlite()
    await db.exec(definicionSql('_nivel_clave').texto)
  })

  afterAll(async () => {
    await db.close()
  })

  async function claveEnLaBase(nombre: string): Promise<string | null> {
    try {
      const { rows } = await db.query<{ c: string }>('select public._nivel_clave($1) as c', [
        nombre,
      ])
      return rows[0]?.c ?? null
    } catch {
      return null
    }
  }

  it('lee las dos reglas de la base', () => {
    expect(checkDeLaTabla.source).not.toContain('no se leyó')
    expect(reglaDeUnPermiso.source).not.toContain('no se leyó')
  })

  it.each(NOMBRES_DIFICILES)(
    'la clave de «%s» pasa lo que la base exige y el patrón de TS',
    async (nombre) => {
      const clave = await claveEnLaBase(nombre)
      if (clave === null) {
        // Un nombre sin al menos dos letras o números no da clave: la base lo rechaza, nada que reconocer.
        expect(nombre.replace(/[^a-zA-Z0-9]/g, '').length).toBeLessThan(2)
        return
      }
      expect(checkDeLaTabla.test(clave)).toBe(true)
      for (const sufijo of ['ver', 'editar']) {
        const permiso = `cotizaciones.nivel.${clave}.${sufijo}`
        expect(reglaDeUnPermiso.test(permiso)).toBe(true)
        expect(esClaveDeNivel(permiso)).toBe(true)
        expect(esClavePermiso(permiso)).toBe(true)
        expect(nivelDeClave(permiso)).toBe(clave)
      }
    },
  )
})

describe('el patrón de TS es el check de la tabla', () => {
  it('ninguna clave que la base admite se pierde (menos «todos», que no genera permisos)', () => {
    const candidatas = ['ab', 'a_', 'a_b', 'costos', 'n_2024', 'a'.repeat(30), 'a1', 'z9_']
    for (const clave of candidatas) {
      expect(checkDeLaTabla.test(clave)).toBe(true)
      expect(esClaveDeNivel(`cotizaciones.nivel.${clave}.ver`)).toBe(true)
    }
    for (const clave of ['a', '9a', '_a', 'A', 'a'.repeat(31), 'a.b', 'ñu']) {
      expect(checkDeLaTabla.test(clave)).toBe(false)
      expect(esClaveDeNivel(`cotizaciones.nivel.${clave}.ver`)).toBe(false)
    }
  })
})

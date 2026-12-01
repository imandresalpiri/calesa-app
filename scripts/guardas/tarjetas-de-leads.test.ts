import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { definicionSql } from '../lib/definicion-sql'

// `leads_de_la_pagina(ids)` recorta los ids a un número escrito en el SQL (`p_leads[1:N]`): no puede importar `MAXIMO_DE_PAGINA_DE_LEADS`. Si el
// máximo del código subiera sin subir el de la base, las tarjetas del final de la página quedarían sin oportunidades ni dueño, en silencio.
const MAXIMO = Number(
  /export const MAXIMO_DE_PAGINA_DE_LEADS = (\d+)\b/.exec(
    readFileSync(join(process.cwd(), 'src/modules/leads/entities/listado.ts'), 'utf8'),
  )?.[1],
)

describe('las tarjetas de /leads', () => {
  it('la base acepta tantos ids como la página más grande de leads', () => {
    expect(Number.isInteger(MAXIMO)).toBe(true)
    const { texto } = definicionSql('leads_de_la_pagina')
    const tope = Number(/p_leads\[1:(\d+)\]/.exec(texto)?.[1])
    expect(tope).toBeGreaterThanOrEqual(MAXIMO)
  })
})

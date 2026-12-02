import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CLAVES_DE_NUEVO } from '../../src/shared/lib/claves-de-nuevo'

const CARPETA = 'supabase/migrations'

// Las claves que admite el `check` de `menu.accion_rapida`: las de la última migración que lo define (la que vale tras un reset).
// Lee las dos formas: la escrita a mano (`'"lead"'::jsonb`) y la del volcado de la base aplastada (`'"lead"'::"jsonb"`).
function clavesDelCheck(): string[] {
  const archivos = readdirSync(CARPETA)
    .filter((a) => a.endsWith('.sql'))
    .sort()
  const definiciones = archivos
    .map((archivo) => readFileSync(join(CARPETA, archivo), 'utf8'))
    .flatMap((sql) =>
      [...sql.matchAll(/preferencias_accion_rapida_valida[\s\S]*?(?:\]|\);)/gi)].map((m) => m[0]),
    )
    .filter((texto) => texto.includes('menu.accion_rapida'))
  const ultima = definiciones.at(-1) ?? ''
  return [...ultima.matchAll(/'"([a-z-]+)"'::"?jsonb"?/g)].map((m) => m[1] ?? '')
}

describe('la acción rápida y el check de la base', () => {
  it('el check admite exactamente las claves de «Nuevo»', () => {
    expect(clavesDelCheck().sort()).toEqual([...CLAVES_DE_NUEVO].sort())
  })
})

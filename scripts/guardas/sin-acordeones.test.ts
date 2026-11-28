import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { acordeonesEn } from './sin-acordeones'

// Un solo nivel de secciones, a la vista (`.claude/rules/ui.md`): ningún acordeón, bloque plegable ni contenido que se muestra u oculta en el
// lugar. Una excepción es un archivo con su motivo; una que ya no se necesita falla («excepción sin uso»).
// «pendiente: …» es una excepción temporal que también está en `docs/PENDIENTES.md`.
const CON_MOTIVO: Record<string, string> = {
  'src/shared/ui/filtros/filter-shell.tsx':
    'el panel de filtros se abre al costado: no esconde una sección',
  'src/modules/flujos/features/revisar/components/franja-de-revisar.tsx':
    'pendiente: la franja «Revisar» nace cerrada y se abre en el lugar; pasarla a un drawer con su URL (docs/PENDIENTES.md)',
  'src/modules/cotizaciones/features/formulas-del-origen/components/archivadas.tsx':
    'pendiente: «Archivadas» se pliega y lee al abrirse; pasarla a un drawer con su URL (docs/PENDIENTES.md)',
}

const RAIZ = process.cwd()

function* archivos(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const ruta = join(dir, e.name)
    if (e.isDirectory()) yield* archivos(ruta)
    else if (/\.tsx$/.test(e.name) && !/\.(test|spec)\./.test(e.name)) yield ruta
  }
}

const relativo = (ruta: string) => relative(RAIZ, ruta).replaceAll('\\', '/')

describe('sin acordeones', () => {
  it('ningún componente pliega contenido, salvo los que figuran con su motivo', () => {
    const halladas: string[] = []
    for (const ruta of archivos(join(RAIZ, 'src'))) {
      const archivo = relativo(ruta)
      if (archivo in CON_MOTIVO) continue
      for (const h of acordeonesEn(readFileSync(ruta, 'utf8'))) {
        halladas.push(`${archivo}:${String(h.linea)} — ${h.motivo}`)
      }
    }
    expect(halladas).toEqual([])
  })

  it('una excepción sigue existiendo y sigue plegando (excepción sin uso)', () => {
    const sinUso: string[] = []
    for (const archivo of Object.keys(CON_MOTIVO)) {
      let texto: string | null = null
      try {
        texto = readFileSync(join(RAIZ, archivo), 'utf8')
      } catch {
        texto = null
      }
      if (texto === null || acordeonesEn(texto).length === 0) sinUso.push(archivo)
    }
    expect(sinUso, 'excepción sin uso').toEqual([])
  })

  it('cada excepción dice su motivo', () => {
    for (const [archivo, motivo] of Object.entries(CON_MOTIVO)) {
      expect(motivo.length, archivo).toBeGreaterThan(10)
    }
  })
})

describe('el detector', () => {
  it('un <details> falla', () => {
    expect(acordeonesEn('<details><summary>x</summary></details>').length).toBeGreaterThan(0)
  })
  it('un <Bloque plegado> falla', () => {
    expect(acordeonesEn('<Bloque titulo="A" plegado>x</Bloque>')).toHaveLength(1)
  })
  it('un import de Accordion o Collapsible falla', () => {
    expect(acordeonesEn("import { Accordion } from 'radix-ui'")).toHaveLength(1)
    expect(acordeonesEn("import * as C from '@radix-ui/react-collapsible'")).toHaveLength(1)
  })
  it('un botón aria-expanded que alterna estado local falla', () => {
    const t = `const [abierta, setAbierta] = useState(false)
<button aria-expanded={abierta} onClick={() => { setAbierta(!abierta) }} />`
    expect(acordeonesEn(t)).toEqual([expect.objectContaining({ linea: 2 })])
  })
  it('un menú, un popover o un combo con aria-expanded no falla', () => {
    const popup = `const [a, setA] = useState(false)
<button aria-haspopup="menu" aria-expanded={a} onClick={() => { setA(!a) }} />`
    const combo = `const [a, setA] = useState(false)
<input role="combobox" aria-expanded={a} onFocus={() => { setA(!a) }} />`
    expect(acordeonesEn(popup)).toEqual([])
    expect(acordeonesEn(combo)).toEqual([])
  })
  it('un disparador de panel por URL no falla', () => {
    expect(acordeonesEn('<button aria-expanded={panel.abierto} onClick={panel.abrir} />')).toEqual(
      [],
    )
  })
  it('los comentarios no cuentan', () => {
    expect(acordeonesEn('// un <details> aquí\n')).toEqual([])
  })
})

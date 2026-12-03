import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { decir, esCierre, leerTopes, pasados } from './docs-pesos.mjs'

// El peso de los docs contra `scripts/docs-topes.txt` (`scripts/docs-pesos.mjs`, que corre `mapa.sh --check`): avisa cuando un doc pasa su
// tope, falla en el PR del cierre de la tanda (o con `modo siempre`) y falla siempre con un tope mal escrito. Las pruebas miden carpetas
// temporales, no los docs reales: `mapa.sh --check` corre en un repo reducido (copias del guion y de `docs-pesos.mjs`, sin `src/`), que
// recorre en un momento; sobre el repo entero cada corrida son segundos, y con la máquina cargada pasaba el tope de la prueba.

const RAIZ = process.cwd()
const carpetas: string[] = []

function armar(archivos: Record<string, string | number>): string {
  const base = mkdtempSync(join(tmpdir(), 'docs-pesos-'))
  carpetas.push(base)
  for (const [ruta, contenido] of Object.entries(archivos)) {
    mkdirSync(dirname(join(base, ruta)), { recursive: true })
    writeFileSync(
      join(base, ruta),
      typeof contenido === 'number' ? 'x'.repeat(contenido) : contenido,
    )
  }
  return base
}
afterEach(() => {
  for (const c of carpetas.splice(0)) rmSync(c, { recursive: true, force: true })
})

const TOPES = 'modo cierre\ndocs/UX.md 2\ndocs/ESTADO.md 3 lineas\nfichas 1\nresto 20\n'

describe('leerTopes', () => {
  it('lee rutas, fichas, resto, líneas y el modo, sin los comentarios', () => {
    const { modo, topes, errores } = leerTopes(
      `# nota\nmodo siempre # por qué\n\ndocs/UX.md 120\ndocs/ESTADO.md 60 lineas\nfichas 8 kb\n`,
    )
    expect(errores).toEqual([])
    expect(modo).toBe('siempre')
    expect(topes).toEqual([
      { clave: 'docs/UX.md', numero: 120, unidad: 'kb', linea: 4 },
      { clave: 'docs/ESTADO.md', numero: 60, unidad: 'lineas', linea: 5 },
      { clave: 'fichas', numero: 8, unidad: 'kb', linea: 6 },
    ])
  })

  it('dice la línea de un tope mal escrito', () => {
    const { errores } = leerTopes(
      'docs/UX.md ciento\ndocs/KIT.md 25 mb\nmodo a veces\ndocs/A.md 1\ndocs/A.md 2\ndocs/B.md\ndocs/C.md 0\n',
    )
    expect(errores).toHaveLength(6)
    expect(errores[0]).toContain('línea 1: «docs/UX.md ciento»')
    expect(errores[1]).toContain('línea 2')
    expect(errores[2]).toContain('línea 3')
    expect(errores[3]).toContain('línea 5: «docs/A.md» tiene dos topes')
    expect(errores[4]).toContain('línea 6')
    expect(errores[5]).toContain('línea 7')
  })
})

describe('pasados', () => {
  it('pasa un doc bajo su tope y marca el que lo excede, con su peso', () => {
    const base = armar({
      'docs/UX.md': 2048,
      'docs/GLOSARIO.md': 100,
      'docs/ESTADO.md': 'a\nb\nc\n',
    })
    expect(pasados(base, leerTopes(TOPES).topes)).toEqual({ pasados: [], errores: [] })
    writeFileSync(join(base, 'docs/UX.md'), 'x'.repeat(2049))
    const { pasados: p } = pasados(base, leerTopes(TOPES).topes)
    expect(p.map((x) => x.ruta)).toEqual(['docs/UX.md'])
    expect(decir(p[0]!)).toBe('docs/UX.md: 2,0 KB, el tope es 2,0 KB')
  })

  it('cuenta las líneas de ESTADO, no los bytes', () => {
    const base = armar({ 'docs/ESTADO.md': 'a\nb\nc\nd\n' })
    const { pasados: p } = pasados(base, leerTopes(TOPES).topes)
    expect(p.map((x) => decir(x))).toEqual(['docs/ESTADO.md: 4 líneas, el tope es 3'])
  })

  it('una ficha de src/ cae en `fichas`; un doc sin tope propio, en `resto` (20 KB si el archivo no lo dice)', () => {
    const base = armar({
      'src/modules/a/CLAUDE.md': 1025,
      'src/modules/b/CLAUDE.md': 1024,
      'docs/NUEVO.md': 20 * 1024 + 1,
      'docs/OTRO.md': 20 * 1024,
    })
    const sinResto = leerTopes('fichas 1\n').topes
    expect(pasados(base, sinResto).pasados.map((x) => x.ruta)).toEqual([
      'docs/NUEVO.md',
      'src/modules/a/CLAUDE.md',
    ])
  })

  it('no mide docs/MAPA.md (se genera)', () => {
    const base = armar({ 'docs/MAPA.md': 500 * 1024 })
    expect(pasados(base, []).pasados).toEqual([])
  })

  it('una ruta de tope que no existe es un error, diciendo cuál', () => {
    const base = armar({ 'docs/UX.md': 1 })
    const { errores } = pasados(base, leerTopes('docs/UXX.md 5\n').topes)
    expect(errores).toEqual(['línea 1: «docs/UXX.md» no existe'])
  })
})

describe('esCierre', () => {
  it('es el PR del cierre de la tanda por su rama (en el CI, la del PR) o por MAPA_CIERRE', () => {
    expect(esCierre({}, 'chore/cerrar-tanda-2026-11-28')).toBe(true)
    expect(esCierre({ GITHUB_HEAD_REF: 'chore/cerrar-tanda-2026-11-28' }, 'main')).toBe(true)
    expect(esCierre({ MAPA_CIERRE: '1' }, 'feat/algo')).toBe(true)
    expect(esCierre({}, 'feat/flujo-tope-de-peso-de-los-docs')).toBe(false)
    expect(esCierre({ GITHUB_HEAD_REF: 'feat/algo' }, 'chore/cerrar-tanda-2026-11-28')).toBe(false)
    expect(esCierre({}, '')).toBe(false)
  })
})

describe('mapa.sh --check › los topes de peso', () => {
  function repoReducido(archivos: Record<string, string | number>): string {
    const base = armar(archivos)
    mkdirSync(join(base, 'scripts'), { recursive: true })
    for (const guion of ['scripts/mapa.sh', 'scripts/docs-pesos.mjs'])
      copyFileSync(join(RAIZ, guion), join(base, guion))
    return base
  }

  function correr(base: string, env: Record<string, string>) {
    const limpio = { ...process.env, MAPA_CIERRE: '', GITHUB_HEAD_REF: '', MAPA_PESOS: '' }
    return spawnSync('bash', ['scripts/mapa.sh', '--check'], {
      cwd: base,
      encoding: 'utf8',
      env: { ...limpio, ...env },
    })
  }

  it('avisa sin fallar un doc grande; falla en el cierre; pasa bajo el tope', () => {
    const base = repoReducido({
      'scripts/docs-topes.txt': TOPES,
      'docs/UX.md': 3000,
      'docs/ESTADO.md': 'a\n',
    })
    const aviso = correr(base, {})
    expect(aviso.status).toBe(0)
    expect(aviso.stderr).toContain('⚠ 1 docs pasan su tope')
    expect(aviso.stderr).toContain('docs/UX.md: 2,9 KB, el tope es 2,0 KB')

    const cierre = correr(base, { MAPA_CIERRE: '1' })
    expect(cierre.status).toBe(1)
    expect(cierre.stderr).toContain('✗ 1 docs pasan su tope')

    // El pre-commit (`MAPA_PESOS=avisar`) nunca falla por peso, ni en el cierre.
    expect(correr(base, { MAPA_CIERRE: '1', MAPA_PESOS: 'avisar' }).status).toBe(0)

    writeFileSync(join(base, 'docs/UX.md'), 'x'.repeat(2000))
    const bajo = correr(base, { MAPA_CIERRE: '1' })
    expect(bajo.status).toBe(0)
    expect(bajo.stderr).not.toContain('pasan su tope')
  })

  it('avisando lista sólo los 5 más pasados; fallando, todos', () => {
    const docs = Object.fromEntries(
      Array.from({ length: 7 }, (_, i) => [`docs/D${i}.md`, (21 + i) * 1024]),
    )
    const base = repoReducido({ 'scripts/docs-topes.txt': 'resto 20\n', ...docs })
    const aviso = correr(base, {})
    expect(aviso.status).toBe(0)
    expect(aviso.stderr).toContain('⚠ 7 docs pasan su tope')
    expect(aviso.stderr).toContain('docs/D6.md')
    expect(aviso.stderr).not.toContain('docs/D0.md')
    expect(aviso.stderr).toContain('… y 2 más')
    const cierre = correr(base, { MAPA_CIERRE: '1' })
    expect(cierre.stderr).toContain('docs/D0.md')
    expect(cierre.stderr).not.toContain('… y')
  })

  it('`modo siempre` falla sin ser el cierre; un tope mal escrito falla diciendo cuál', () => {
    const siempre = repoReducido({
      'scripts/docs-topes.txt': TOPES.replace('modo cierre', 'modo siempre'),
      'docs/UX.md': 3000,
      'docs/ESTADO.md': 'a\n',
    })
    expect(correr(siempre, {}).status).toBe(1)

    const malo = repoReducido({ 'scripts/docs-topes.txt': 'docs/UX.md mucho\n', 'docs/UX.md': 1 })
    const r = correr(malo, {})
    expect(r.status).toBe(1)
    expect(r.stderr).toContain('scripts/docs-topes.txt línea 1: «docs/UX.md mucho»')
  })

  it('los topes reales están bien escritos y apuntan a docs que existen', () => {
    const { errores, topes } = leerTopes(readFileSync(join(RAIZ, 'scripts/docs-topes.txt'), 'utf8'))
    expect(errores).toEqual([])
    expect(pasados(RAIZ, topes).errores).toEqual([])
  })
})

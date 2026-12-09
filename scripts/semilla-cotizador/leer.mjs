// Lee la configuración del cotizador (`consulta.sql`, sólo `select`) de la demo enlazada o de la base local del carril, y devuelve el texto
// JSON de su fila `doc` (nunca un objeto ya parseado: los números pasan por `analizar()`). No escribe en ninguna base.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stackLocal } from '../lib/stack-local.mjs'

export const CONSULTA = fileURLToPath(new URL('./consulta.sql', import.meta.url))
// b_ip: otra app, con datos reales. Nunca (docs/DESPLIEGUE.md › «La base remota»).
const B_IP = 'baursalbatwztsaevlef'

/** Un error con el código de salida del script: 64 (uso: sin proyecto enlazado o b_ip), 69 (la base no respondió). */
export class ErrorDeLectura extends Error {
  constructor(mensaje, codigo) {
    super(mensaje)
    this.codigo = codigo
  }
}

const git = (raiz, ...args) =>
  spawnSync('git', ['-C', raiz, ...args], { encoding: 'utf8' }).stdout.trim()

/**
 * La carpeta enlazada con la demo: la del árbol si tiene `supabase/.temp/project-ref`; si no (un worktree no lo trae), la del checkout
 * principal, el padre de `git rev-parse --git-common-dir`.
 */
export function proyectoEnlazado(raiz) {
  const candidatas = [
    git(raiz, 'rev-parse', '--show-toplevel'),
    path.dirname(git(raiz, 'rev-parse', '--path-format=absolute', '--git-common-dir')),
  ].filter(Boolean)
  for (const dir of candidatas) {
    const archivo = path.join(dir, 'supabase', '.temp', 'project-ref')
    if (existsSync(archivo)) return { ref: readFileSync(archivo, 'utf8').trim(), workdir: dir }
  }
  throw new ErrorDeLectura('no hay proyecto enlazado: supabase link lo hace la persona.', 64)
}

/** La fila `doc` de la salida JSON de `supabase db query` (los avisos de la CLI pueden venir antes de la primera `{`). */
export function docDeLaSalida(salida) {
  const i = salida.indexOf('{')
  if (i < 0) throw new Error('la CLI no devolvió JSON')
  const j = JSON.parse(salida.slice(i))
  const doc = j.rows?.[0]?.doc
  if (typeof doc !== 'string') throw new Error(j.error?.message ?? 'la consulta no devolvió doc')
  return doc
}

function consultar(raiz, args, queBase) {
  const r = spawnSync(
    'pnpm',
    ['exec', 'supabase', 'db', 'query', ...args, '--output-format', 'json', '-f', CONSULTA],
    { cwd: raiz, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: 180_000 },
  )
  try {
    if (r.status !== 0) throw new Error(`salió con ${String(r.status ?? r.signal)}`)
    return docDeLaSalida(r.stdout)
  } catch (e) {
    const cola = `${r.stdout ?? ''}\n${r.stderr ?? ''}\n${e.message}`
      .trim()
      .split('\n')
      .slice(-5)
      .join('\n')
    throw new ErrorDeLectura(`${queBase} no respondió:\n${cola}`, 69)
  }
}

/** El `doc` de la demo enlazada (`--linked`), desde la carpeta que tiene el enlace. */
export function leerDeLaDemo(raiz) {
  const { ref, workdir } = proyectoEnlazado(raiz)
  console.log(`demo: ${ref}`)
  if (ref === B_IP) throw new ErrorDeLectura('el proyecto enlazado es b_ip: nunca.', 64)
  return consultar(raiz, ['--linked', '--workdir', workdir], 'la demo')
}

/** El `doc` de la base local de este árbol (la del carril si lo es). */
export function leerDeLaLocal(raiz) {
  return consultar(raiz, ['--db-url', `${stackLocal(raiz).urlDb}?sslmode=disable`], 'la base local')
}

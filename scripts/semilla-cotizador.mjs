// La semilla del cotizador sale de la demo: lee su configuración (sólo `select`: `semilla-cotizador/consulta.sql`) y escribe
// `supabase/semillas/cotizador-*.sql` y `[db.seed] sql_paths` de `supabase/config.toml`, estables (dos corridas sin cambios en la demo no dejan
// diff). Todo se arma en memoria antes de tocar el disco: ante un error no escribe nada.
//
// Uso: pnpm semilla:cotizador [--local] [--comprobar]
//   --local      lee la base local de este árbol (la del carril), no la demo
//   --comprobar  no escribe: compara con lo que hay en disco y sale con 1 si difiere
import { rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { diferencias, semillaEsperada } from './semilla-cotizador/comprobar.mjs'
import { leerDeLaDemo, leerDeLaLocal } from './semilla-cotizador/leer.mjs'

const raiz = process.cwd()
const args = new Set(process.argv.slice(2))
const desconocidos = [...args].filter((a) => a !== '--local' && a !== '--comprobar')

try {
  if (desconocidos.length > 0)
    throw Object.assign(new Error(`no conozco ${desconocidos.join(' ')}`), { codigo: 64 })
  const texto = args.has('--local') ? leerDeLaLocal(raiz) : leerDeLaDemo(raiz)
  const esperada = semillaEsperada(raiz, texto)
  const distintas = diferencias(raiz, esperada)
  if (args.has('--comprobar')) {
    if (distintas.length > 0) {
      console.error(`✗ la semilla del cotizador difiere: ${distintas.join(', ')}`)
      process.exit(1)
    }
    console.log('✓ semilla del cotizador: sin diferencias')
  } else {
    for (const [ruta, contenido] of esperada.archivos)
      writeFileSync(path.join(raiz, ruta), contenido)
    for (const ruta of esperada.sobrantes) rmSync(path.join(raiz, ruta))
    console.log(
      `✓ semilla del cotizador: ${[...esperada.archivos.keys()].join(', ')}` +
        (esperada.sobrantes.length > 0 ? ` (quitados: ${esperada.sobrantes.join(', ')})` : ''),
    )
  }
} catch (e) {
  console.error(`✗ ${e.message}`)
  process.exit(e.codigo ?? 1)
}

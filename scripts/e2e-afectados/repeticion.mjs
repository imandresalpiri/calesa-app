// Los specs que la rama agrega o cambia, y cómo se corren en local: como el CI (`--repeat-each=3 --retries=0`, escritorio) para esos;
// lo demás, como siempre (`scripts/e2e-afectados.mjs`). Un e2e intermitente de la rama aparece aquí y no en el CI (T835, T777).
// Puro, salvo `comandoDeCorrida`, que sólo arma el texto del comando. Se prueba en `e2e-afectados-repeticion.test.ts`.
import { cambiosDeGit, REPETICIONES, specsARepetir } from '../e2e-dirigidos.mjs'

/**
 * Los specs que la rama agrega (A) o modifica (M) y siguen existiendo. `nameStatus`: las líneas de `git diff --name-status <base>` más
 * los archivos nuevos sin commitear como `A\t<archivo>`. Un spec borrado (D) no entra. Sin tope: el de `e2e-afectados` ya acota.
 */
export function repetidosDeLaRama(nameStatus, existentes) {
  // Un spec renombrado (R) es nuevo bajo su nombre: cuenta como A. (`specsARepetir`, el del CI, lo deja fuera; aquí no.)
  const sinRenombres = nameStatus
    .split('\n')
    .filter(Boolean)
    .map((fila) => fila.replace(/^R\d*\t[^\t]*\t/, 'A\t'))
    .join('\n')
  return specsARepetir(cambiosDeGit(sinRenombres, ''), existentes, Number.POSITIVE_INFINITY).specs
}

/**
 * Parte lo elegido en tres grupos: `repetir` (los de la rama, siempre; un spec de la rama que el tope dejó fuera entra igual y se dice en
 * `fueraDelTope`), `soloEscritorio` (los que entran sólo por un texto que se fue) y `resto` (lo demás elegido, en los proyectos de la
 * rama). Cada spec cuenta una vez.
 */
export function planDeCorrida(elegidos, repetidos, soloEscritorio = []) {
  const repetir = [...new Set(repetidos)].sort()
  const dentro = new Set(elegidos)
  const sinRepetir = [...dentro].filter((s) => !repetir.includes(s)).sort()
  const apartados = new Set(soloEscritorio)
  return {
    repetir,
    resto: sinRepetir.filter((s) => !apartados.has(s)),
    soloEscritorio: sinRepetir.filter((s) => apartados.has(s)),
    fueraDelTope: repetir.filter((s) => !dentro.has(s)),
  }
}

/**
 * El guion que corre los grupos dentro de UN solo candado (`pnpm test:e2e` reconstruiría la app cada vez). Lee de su entorno
 * `E2E_REPETIR`, `E2E_RESTO`, `E2E_SOLO_ESCRITORIO` y `E2E_PROYECTOS`, los de `E2E_RESTO` (listas separadas por espacio). Sale con 0 si
 * todo pasó; 81 si cayó un repetido, 82 si cayó otro y 83 si cayeron los dos (códigos propios: el candado sale con 64 o 75 y Playwright
 * con 1). Cada grupo corre aunque otro haya caído.
 */
export const CODIGO_REPETIDO = 81
export const CODIGO_RESTO = 82
export const CODIGO_AMBOS = 83
export const GUION_DE_CORRIDA = `st=0
otro=0
if [ -n "$E2E_REPETIR" ]; then
  pnpm exec playwright test $E2E_REPETIR --project=escritorio --repeat-each=${String(REPETICIONES)} --retries=0
  [ $? -ne 0 ] && st=$((st + 1))
fi
if [ -n "$E2E_RESTO" ]; then
  set --
  for p in $E2E_PROYECTOS; do set -- "$@" "--project=$p"; done
  pnpm exec playwright test $E2E_RESTO "$@"
  [ $? -ne 0 ] && otro=2
fi
if [ -n "$E2E_SOLO_ESCRITORIO" ]; then
  pnpm exec playwright test $E2E_SOLO_ESCRITORIO --project=escritorio
  [ $? -ne 0 ] && otro=2
fi
st=$((st + otro))
[ $st -eq 0 ] && exit 0
exit $((80 + st))`

/** Los argumentos de `scripts/candado.sh` y el entorno para `GUION_DE_CORRIDA`. */
export function comandoDeCorrida({ repetir, resto, soloEscritorio = [], interfaz }) {
  return {
    args: ['scripts/candado.sh', 'test:e2e', '--', 'bash', '-c', GUION_DE_CORRIDA],
    env: {
      E2E_PROD: '1',
      E2E_REPETIR: repetir.join(' '),
      E2E_RESTO: resto.join(' '),
      E2E_SOLO_ESCRITORIO: soloEscritorio.join(' '),
      E2E_PROYECTOS: interfaz ? 'escritorio movil' : 'escritorio',
    },
  }
}

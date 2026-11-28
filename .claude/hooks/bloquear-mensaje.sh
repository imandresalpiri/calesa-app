# shellcheck shell=bash
# El mensaje de un `git commit` en el hook de Bash: lo carga `bloquear-peligrosos.sh` (que pone `bloquear`, `CMD` y `CWD`) y se prueba
# con él (`scripts/guardas/bloquear-peligrosos.casos.ts`). Un mensaje que commitlint rechaza se rechaza aquí, antes de correr el
# pre-commit entero (format, lint, typecheck y mapa): git corre `commit-msg` siempre después de `pre-commit`, y el rechazo llegaba
# tras 6 a 10 s o más de trabajo perdido. Lee `-m` (uno o varios), `-F <archivo>` y `-F -` con un heredoc (`mensaje-del-commit.mjs`)
# y lo pasa por `node_modules/.bin/commitlint` con la configuración del repo (sin red). Lo que no puede leer sin ejecutar algo
# (sin `-m` ni `-F`, `--amend` sin mensaje, una variable, `$(…)`) o commitlint que no puede juzgar (no instalado, otra falla), pasa:
# `commit-msg` de lefthook sigue siendo la guarda.

MENSAJE_DEL_COMMIT="$(dirname "${BASH_SOURCE[0]}")/mensaje-del-commit.mjs"
RAIZ_DE_LOS_HOOKS="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

revisar_mensaje_del_commit() {
  case "$CMD" in *commit*) ;; *) return 0 ;; esac
  [ -r "$MENSAJE_DEL_COMMIT" ] || bloquear "Falta $MENSAJE_DEL_COMMIT (el lector del mensaje de commit del hook): sin él no corre nada."
  if ! command -v node >/dev/null 2>&1; then
    printf '%s\n' "node no está en el PATH: el mensaje del commit no se revisó antes del pre-commit." >&2
    return 0
  fi
  local salida rc=0
  salida=$(printf '%s' "$CMD" | node "$MENSAJE_DEL_COMMIT" "$CWD" "$RAIZ_DE_LOS_HOOKS" 2>&1) || rc=$?
  [ "$rc" = 2 ] && bloquear "$salida"
  [ -n "$salida" ] && printf '%s\n' "$salida" >&2
  return 0
}

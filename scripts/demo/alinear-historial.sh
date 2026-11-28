#!/usr/bin/env bash
# Tras aplastar las migraciones (`pnpm db:aplastar`), alinea el historial del proyecto ENLAZADO con el repo: marca como revertidas las
# versiones que el proyecto tiene y el repo ya no (las que la base aplastada reemplaza), sin tocar el esquema ni los datos. La base
# lleva la versión de la última que reemplaza, así que el proyecto ya la tiene por aplicada y `db push` no la vuelve a correr.
#
#   bash scripts/demo/alinear-historial.sh
#
# La corre `.github/workflows/demo.yml` antes de `db push` (y una persona en producción: docs/DESPLIEGUE.md › «Tras aplastar»).
# Sin versiones de más no hace nada. Si el proyecto NO tiene aplicada la versión de la base, mira qué reemplaza la base, leído de git
# (el commit anterior al que la agregó, no se adivina): si el proyecto tiene todas esas versiones, la base nació dentro del mismo PR
# que aplastó (su versión es la de una migración que ningún proyecto llegó a tener) y se alinea igual, marcándola aplicada. Si le
# falta alguna otra (o no hay historia de git: `fetch-depth: 0`), no toca nada y sale con 1: ese proyecto se resetea
# (`scripts/demo/resetear.sh`) o se le aplican antes las migraciones que le faltan.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
sb() { pnpm exec supabase "$@" 2> >(grep -v -i -E 'new version|recommend updating|^We recommend' >&2); }

# «   20261028180656 | 20261028180656 | 2026-10-28 18:06:56»: la versión local y la remota, vacía la que falta.
LISTA=$(sb migration list --linked)
fila() { printf '%s\n' "$LISTA" | awk -F'|' 'NF >= 2 { l = $1; r = $2; gsub(/[^0-9]/, "", l); gsub(/[^0-9]/, "", r); if (l != "" || r != "") print l ":" r }'; }
mapfile -t DE_MAS < <(fila | awk -F: '$1 == "" && $2 != "" { print $2 }')
if [ "${#DE_MAS[@]}" -eq 0 ]; then
  echo "✓ el historial ya está alineado con el repo."
  exit 0
fi

BASE=$(find supabase/migrations -maxdepth 1 -name '*_base.sql' -printf '%f\n' | LC_ALL=C sort | head -n 1)
VERSION="${BASE%%_*}"
[ -n "$VERSION" ] || { echo "✗ no encuentro la base en supabase/migrations." >&2; exit 1; }
# Las versiones que reemplaza la base: las migraciones del commit anterior al que la agregó (menos la versión de la base misma, que si
# nació en el mismo PR no estaba ahí).
reemplazadas() {
  local commit
  commit=$(git log -1 --format=%H --diff-filter=A -- "supabase/migrations/$BASE") || return 1
  [ -n "$commit" ] || return 1
  git rev-parse --verify -q "${commit}^" >/dev/null || return 1
  git ls-tree --name-only "${commit}^" supabase/migrations/ | sed -n 's#^.*/\([0-9][0-9]*\)_.*\.sql$#\1#p' | grep -vx "$VERSION" || true
}
APLICAR_BASE=no
if ! fila | grep -qx "${VERSION}:${VERSION}"; then
  if ! REEMPLAZADAS=$(reemplazadas) || [ -z "$REEMPLAZADAS" ]; then
    echo "✗ el proyecto tiene ${#DE_MAS[@]} versiones que el repo no tiene y NO tiene aplicada la de la base ($VERSION), y no puedo leer de git" >&2
    echo "  qué migraciones reemplaza (¿checkout superficial? hace falta \`fetch-depth: 0\`). No se toca nada." >&2
    exit 1
  fi
  FALTAN=$(comm -23 <(printf '%s\n' "$REEMPLAZADAS" | LC_ALL=C sort -u) <(printf '%s\n' "${DE_MAS[@]}" | LC_ALL=C sort -u))
  if [ -n "$FALTAN" ]; then
    echo "✗ el proyecto tiene ${#DE_MAS[@]} versiones que el repo no tiene y NO tiene aplicada la de la base ($VERSION):" >&2
    echo "  le faltaba alguna de las migraciones aplastadas ($(printf '%s' "$FALTAN" | tr '\n' ' ')). No se toca nada: reséteala o aplícale antes lo que le falta." >&2
    exit 1
  fi
  APLICAR_BASE=si
fi
for v in "${DE_MAS[@]}"; do
  if [ "$v" \> "$VERSION" ]; then
    echo "✗ el proyecto tiene la versión $v, posterior a la base ($VERSION), que el repo no tiene: no es de un aplastado." >&2
    exit 1
  fi
done
sb migration repair --linked --status reverted "${DE_MAS[@]}" >/dev/null
if [ "$APLICAR_BASE" = si ]; then
  sb migration repair --linked --status applied "$VERSION" >/dev/null
  echo "✓ ${#DE_MAS[@]} versiones aplastadas marcadas como revertidas y la base ($VERSION, nacida en el PR del aplastado) como aplicada."
else
  echo "✓ ${#DE_MAS[@]} versiones aplastadas marcadas como revertidas; la base ($VERSION) sigue aplicada."
fi

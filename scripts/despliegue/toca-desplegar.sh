#!/usr/bin/env bash
# ¿Toca desplegar? Cuenta las integraciones a main (un commit por PR: se integra con squash) desde el último despliegue, marcado con
# una etiqueta `despliegue/<fecha>`. Lo usa `.github/workflows/demo.yml` (docs/DESPLIEGUE.md › «La demo»).
#
#   bash scripts/despliegue/toca-desplegar.sh [cada]     (cada: 10 por omisión)
#
# Escribe `toca=si|no` y `desde=<n>` en $GITHUB_OUTPUT (o en stdout). Sin ninguna etiqueta toca (el primer despliegue).
# Necesita la historia y las etiquetas: `actions/checkout` con `fetch-depth: 0`.
set -euo pipefail
CADA="${1:-10}"
ULTIMA=$(git tag --list 'despliegue/*' --merged HEAD --sort=-creatordate | head -n 1)
if [ -z "$ULTIMA" ]; then
  N="sin-etiqueta"
  TOCA=si
else
  N=$(git rev-list --count --first-parent "$ULTIMA..HEAD")
  if [ "$N" -ge "$CADA" ]; then TOCA=si; else TOCA=no; fi
fi
echo "${ULTIMA:-ningún despliegue}: $N integraciones desde entonces (se despliega cada $CADA) → toca=$TOCA"
{
  echo "toca=$TOCA"
  echo "desde=$N"
} >>"${GITHUB_OUTPUT:-/dev/stdout}"

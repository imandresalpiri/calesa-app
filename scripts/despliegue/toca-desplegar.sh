#!/usr/bin/env bash
# ¿Toca desplegar? Cuenta las integraciones a main (un commit por PR: se integra con squash) desde el último despliegue de producción
# en Vercel. Lo usa `.github/workflows/demo.yml` (docs/DESPLIEGUE.md › «La demo»).
#
#   bash scripts/despliegue/toca-desplegar.sh <cada> [<ms>]
#
# <ms>: cuándo se creó el último despliegue listo de producción (epoch en milisegundos, como lo da la API de Vercel); vacío = nunca
# se desplegó y toca. Escribe `toca=si|no` y `desde=<n>` en $GITHUB_OUTPUT (o en stdout). Necesita la historia de main:
# `actions/checkout` con `fetch-depth: 0`.
set -euo pipefail
CADA="${1:?falta cada cuántas integraciones}"
MS="${2:-}"
if [ -z "$MS" ]; then
  N="sin-despliegue"
  TOCA=si
else
  N=$(git rev-list --count --first-parent --since="@$((MS / 1000))" HEAD)
  if [ "$N" -ge "$CADA" ]; then TOCA=si; else TOCA=no; fi
fi
echo "$N integraciones desde el último despliegue (se despliega cada $CADA) → toca=$TOCA"
{
  echo "toca=$TOCA"
  echo "desde=$N"
} >>"${GITHUB_OUTPUT:-/dev/stdout}"

#!/usr/bin/env bash
# CheckPortal — despliegue automatizado (git pull + rebuild Docker).
set -euo pipefail

BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo main)"
echo "[CheckPortal] Rama actual: ${BRANCH}"

echo "[CheckPortal] 1/3 Git pull..."
git pull origin "${BRANCH}"

echo "[CheckPortal] 2/3 Deteniendo contenedor previo (logs limpios)..."
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  COMPOSE="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE="docker-compose"
else
  echo "ERROR: docker compose no encontrado." >&2
  exit 1
fi

${COMPOSE} down 2>/dev/null || true

echo "[CheckPortal] 3/3 Reconstruyendo imagen y arrancando en segundo plano..."
${COMPOSE} build --pull
${COMPOSE} up -d --remove-orphans
${COMPOSE} logs --tail=50 checkportal || true

echo "[CheckPortal] OK. Disponible en http://localhost:${HOST_PORT:-8082} (interno:${PORT:-5055})."

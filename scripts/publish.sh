#!/usr/bin/env bash
# Uso: scripts/publish.sh "mensaje de commit"   (DEPLOY_DIR por defecto: ~/Documents/jardin)
set -euo pipefail

msg="${1:?uso: scripts/publish.sh \"mensaje de commit\"}"
deploy="${DEPLOY_DIR:-$HOME/Documents/jardin}"
cd "$(dirname "$0")/.."

[ -d "$deploy/.git" ] || { echo "DEPLOY_DIR sin repo git: $deploy" >&2; exit 1; }

pnpm build
rsync -a --delete --exclude .git dist/ "$deploy"/

cd "$deploy"
git add -A
if git diff --cached --quiet; then
  echo "Nada que publicar: dist idéntico a lo desplegado." >&2
  exit 1
fi
git -c user.name=jardin -c user.email=jardin@users.noreply.github.com commit -m "$msg"

trap 'gh auth switch -u JoseluisLarrazabal' EXIT
gh auth switch -u jencarlosmoral3-max
git push origin main

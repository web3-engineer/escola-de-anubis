#!/usr/bin/env bash
# Publica o commit atual no servidor. Uso, na raiz do projeto:
#   SERVIDOR=root@<ip> CHAVE=~/.ssh/<chave> deploy/publicar.sh
# Cada versão fica em $PASTA/versoes/<commit>; as chaves ficam só em $PASTA/.env, no servidor.
set -euo pipefail

SERVIDOR=${SERVIDOR:?defina SERVIDOR=usuario@ip}
PASTA=${PASTA:-/opt/escola-de-anubis}
remoto() { ssh ${CHAVE:+-i "$CHAVE"} "$SERVIDOR" "$@"; }

cd "$(git rev-parse --show-toplevel)"
if [ -n "$(git status --porcelain)" ]; then
  echo "Há mudanças sem commit: salve antes de publicar." >&2
  exit 1
fi
versao=$(git rev-parse --short HEAD)

if ! remoto "test -f '$PASTA/.env'"; then
  echo "Falta $PASTA/.env no servidor (veja docs/DEPLOY.md)." >&2
  exit 1
fi

echo "Enviando $versao..."
remoto "mkdir -p '$PASTA/versoes/$versao'"
git archive HEAD | remoto "tar -x -C '$PASTA/versoes/$versao'"

echo "Construindo e trocando a versão..."
remoto "set -e
  cd '$PASTA/versoes/$versao'
  ln -sfn '$PASTA/.env' .env
  export APP_VERSAO='$versao'
  docker compose build --quiet
  docker compose up -d --wait
  # Guarda as três imagens mais novas, para poder voltar atrás.
  docker images escola-de-anubis --format '{{.Tag}}' | tail -n +4 | sed 's/^/escola-de-anubis:/' | xargs -r docker rmi || true"

echo "No ar: $versao. Para voltar: ssh no servidor, cd $PASTA/versoes/<anterior> e APP_VERSAO=<anterior> docker compose up -d --wait"

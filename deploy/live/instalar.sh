#!/usr/bin/env bash
# Instala ou atualiza as lives no servidor. Uso, na raiz do projeto, depois de publicar o site:
#   SERVIDOR=root@<ip> CHAVE=~/.ssh/<chave> deploy/live/instalar.sh
# As chaves são criadas no próprio servidor, na primeira vez, e nunca aparecem na tela.
set -euo pipefail

SERVIDOR=${SERVIDOR:?defina SERVIDOR=usuario@ip}
PASTA=${PASTA:-/opt/escola-de-anubis}
ENDERECO=${ENDERECO:-live.escoladeanubis.com.br}
remoto() { ssh ${CHAVE:+-i "$CHAVE"} "$SERVIDOR" "$@"; }
cd "$(dirname "$0")"

ip=${SERVIDOR#*@}
[ "$(dig +short "$ENDERECO" A | tail -1)" = "$ip" ] || { echo "✗ $ENDERECO ainda não aponta para $ip. Crie o registro A e espere alguns minutos." >&2; exit 1; }
remoto "docker volume inspect escola-de-anubis_midias >/dev/null" || { echo "✗ Publique o site antes: ele cria o volume das mídias." >&2; exit 1; }

echo "Enviando a configuração..."
remoto "mkdir -p '$PASTA/live'"
# Recria sempre: o contêiner aberto continuaria lendo a configuração antiga. Derruba quem estiver ao vivo por alguns segundos.
COPYFILE_DISABLE=1 tar -c docker-compose.yml livekit.yaml | remoto "tar -x -C '$PASTA/live'"

remoto "set -e; umask 077; cd '$PASTA'
  if ! grep -q '^LIVEKIT_API_SECRET=.' .env; then
    cp -p .env .env.anterior
    [ -z \"\$(tail -c1 .env)\" ] || echo >> .env
    printf 'LIVEKIT_URL=http://escola-live:7880\nLIVEKIT_WSS=wss://$ENDERECO\nLIVEKIT_API_KEY=escola%s\nLIVEKIT_API_SECRET=%s\n' \"\$(openssl rand -hex 6)\" \"\$(openssl rand -hex 32)\" >> .env
    echo '✓ Chaves criadas no servidor.'
  fi
  { grep -E '^(LIVEKIT_API_KEY|LIVEKIT_API_SECRET|REDE_CADDY)=' .env; echo 'IP_PUBLICO=$ip'; } > live/.env
  cd live && docker compose pull --quiet && docker compose up -d --wait --force-recreate --remove-orphans"
echo "✓ Salas e gravador no ar. Falta o Caddy (docs/DEPLOY.md, 2.4) e reiniciar o site para ele ler as chaves."

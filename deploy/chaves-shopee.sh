#!/usr/bin/env bash
# Guarda no .env do servidor as duas chaves da Shopee (Programa de Afiliados). Nada do que você cola aparece na tela.
# Uso: SERVIDOR=root@<ip> CHAVE=~/.ssh/<chave> deploy/chaves-shopee.sh   (depois, publicar de novo)
set -euo pipefail
umask 077

SERVIDOR=${SERVIDOR:?defina SERVIDOR=usuario@ip}
PASTA=${PASTA:-/opt/escola-de-anubis}
remoto() { ssh ${CHAVE:+-i "$CHAVE"} "$SERVIDOR" "$@"; }
falhar() { echo "✗ $*" >&2; exit 1; }

remoto "test -f '$PASTA/.env'" || falhar "Não achei $PASTA/.env no servidor."

# pedir <texto> <formato>: repete até o formato bater e deixa o valor em RESPOSTA.
pedir() {
  while true; do
    printf '%s\n  Cole aqui e aperte Enter (não aparece nada na tela, é assim mesmo): ' "$1"
    IFS= read -rs RESPOSTA || falhar "Cancelado. Nada foi gravado."
    echo
    RESPOSTA=$(printf '%s' "$RESPOSTA" | tr -d '[:space:]"\\')
    if [[ $RESPOSTA =~ $2 ]]; then echo "  ✓ Recebido."; return; fi
    echo "  ✗ Não parece essa chave. Confira se copiou a certa, inteira."
  done
}

echo "As duas ficam no portal de afiliados da Shopee, na página Open API."
pedir '1 de 2 · App ID (só números)' '^[0-9]{5,}$'
app=$RESPOSTA
pedir '2 de 2 · Secret (letras e números)' '^[A-Za-z0-9]{16,}$'
segredo=$RESPOSTA

# Pela entrada padrão, fora da lista de processos. O arquivo só é trocado depois de escrito inteiro.
printf 'SHOPEE_APP_ID=%s\nSHOPEE_SECRET=%s\n' "$app" "$segredo" | remoto "umask 077; cd '$PASTA' \
  && { grep -vE '^SHOPEE_(APP_ID|SECRET)=' .env; cat; } > .env.novo && cp -p .env .env.anterior && mv .env.novo .env"

echo
echo "✓ Pronto: as chaves estão no servidor. Pode avisar o Claude."

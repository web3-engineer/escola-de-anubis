#!/usr/bin/env bash
# Preenche o .env do servidor. Só pergunta o que não dá para descobrir sozinho; nada do que você cola aparece na tela.
# Uso: SERVIDOR=root@<ip> CHAVE=~/.ssh/<chave> deploy/chaves.sh
set -euo pipefail
umask 077

SERVIDOR=${SERVIDOR:?defina SERVIDOR=usuario@ip}
PASTA=${PASTA:-/opt/escola-de-anubis}
REF=${REF:-vwgvvimpzajnpxxjpawe}
SUPABASE=https://$REF.supabase.co
SITE=${SITE:-https://escoladeanubis.com.br}
ZAEON_ENV=${ZAEON_ENV:-$HOME/Documents/Projects.nosync/zaeon-os/.env}
remoto() { ssh ${CHAVE:+-i "$CHAVE"} "$SERVIDOR" "$@"; }
falhar() { echo "✗ $*" >&2; exit 1; }
cd "$(dirname "$0")/.."

# Código HTTP de uma consulta; os cabeçalhos (com a chave) vão pela entrada padrão, fora da lista de processos.
codigo() { curl -s -m 20 -o /dev/null -w '%{http_code}' -K - "$1" || true; }
# A "anon" vai para o navegador de todos: se a colada tiver poder de admin, é a secreta, e não pode passar.
testar_anon() {
  if [ "$(testar_servico "$1")" = 200 ]; then echo trocada; return; fi
  printf 'header = "apikey: %s"\n' "$1" | codigo "$SUPABASE/auth/v1/settings"
}
testar_servico() { printf 'header = "apikey: %s"\nheader = "Authorization: Bearer %s"\n' "$1" "$1" | codigo "$SUPABASE/auth/v1/admin/users?per_page=1"; }
testar_anthropic() { printf 'header = "x-api-key: %s"\nheader = "anthropic-version: 2023-06-01"\n' "$1" | codigo https://api.anthropic.com/v1/models; }

# pedir <função de teste> <texto>: repete até a chave funcionar e a deixa em RESPOSTA.
pedir() {
  local r
  while true; do
    printf '%s\n  Cole aqui e aperte Enter (não aparece nada na tela, é assim mesmo): ' "$2"
    IFS= read -rs RESPOSTA || falhar "Cancelado. Nada foi gravado."
    echo
    RESPOSTA=$(printf '%s' "$RESPOSTA" | tr -d '[:space:]"\\')
    [ -n "$RESPOSTA" ] || { echo "  Não chegou nada. Tente de novo."; continue; }
    r=$("$1" "$RESPOSTA")
    case $r in
      200) echo "  ✓ Funciona."; return ;;
      trocada) echo "  ✗ Essa é a service_role (secreta). Aqui vai a anon." ;;
      401|403) echo "  ✗ Essa chave foi recusada. Confira se copiou a certa, inteira." ;;
      *) echo "  ✗ Não consegui testar (resposta $r). Confira a internet e tente de novo." ;;
    esac
  done
}

echo "Conferindo o servidor..."
remoto true || falhar "Não consegui entrar no servidor."
rede=$(remoto 'c=$(docker ps --filter publish=443 --format "{{.Names}}" | head -1); [ -n "$c" ] && docker inspect "$c" --format "{{range \$n, \$_ := .NetworkSettings.Networks}}{{\$n}}{{\"\\n\"}}{{end}}" | head -1') || true
[ -n "$rede" ] || falhar "Não achei o Caddy no servidor."
echo "✓ Servidor e Caddy (rede $rede)"

google=$(grep -E '^GOOGLE_(PROJECT_ID|CLIENT_EMAIL|PRIVATE_KEY|LOCATION)=.' "$ZAEON_ENV") || true
[ "$(printf '%s\n' "$google" | grep -c .)" -eq 4 ] || falhar "Não achei as 4 variáveis do Google em $ZAEON_ENV."
echo "✓ Google (copiado do Zaeon)"

# O par das notificações se gera uma vez só: se já existe no servidor, fica o mesmo.
vapid=$(remoto "grep -E '^(NEXT_PUBLIC_VAPID_PUBLIC_KEY|VAPID_PRIVATE_KEY)=.' '$PASTA/.env' 2>/dev/null | tail -2") || true
if [ "$(printf '%s\n' "$vapid" | grep -c .)" -ne 2 ]; then
  vapid=$(node scripts/gerar-vapid.mjs | grep -v '^VAPID_SUBJECT')
fi
echo "✓ Notificações"

# As da Shopee têm script próprio (chaves-shopee.sh): se já estão no servidor, ficam.
shopee=$(remoto "grep -E '^SHOPEE_(APP_ID|SECRET)=.' '$PASTA/.env' 2>/dev/null") || true

echo
echo "Faltam 3 chaves. Vou abrir a página do Supabase no navegador."
open "https://supabase.com/dashboard/project/$REF/settings/api-keys/legacy" 2>/dev/null || true
echo
pedir testar_anon "1 de 3 · Supabase, chave \"anon\" (public)"
anon=$RESPOSTA
echo
pedir testar_servico "2 de 3 · Supabase, chave \"service_role\" (secret; clique em Reveal). Fica na mesma página"
servico=$RESPOSTA
echo
echo "Agora abro a página da Anthropic."
open "https://console.anthropic.com/settings/keys" 2>/dev/null || true
pedir testar_anthropic "3 de 3 · Anthropic: clique em Create Key, dê o nome escola-servidor e copie"
anthropic=$RESPOSTA
echo
printf 'Deixar qualquer pessoa entrar SEM convite? (s/N) '
read -r porta || porta=
case $porta in [sS]*) porta=1 ;; *) porta= ;; esac

{
  printf 'NEXT_PUBLIC_SUPABASE_URL=%s\n' "$SUPABASE"
  printf 'NEXT_PUBLIC_SUPABASE_ANON_KEY=%s\n' "$anon"
  printf 'SUPABASE_SERVICE_ROLE_KEY=%s\n' "$servico"
  printf 'ANTHROPIC_API_KEY=%s\n' "$anthropic"
  printf '%s\n%s\n' "$google" "$vapid"
  [ -z "$shopee" ] || printf '%s\n' "$shopee"
  printf 'VAPID_SUBJECT=%s\nPORTA_ABERTA=%s\nREDE_CADDY=%s\n' "$SITE" "$porta" "$rede"
} | remoto "umask 077; mkdir -p '$PASTA' && cd '$PASTA' && cat > .env.novo && { [ ! -f .env ] || cp -p .env .env.anterior; } && mv .env.novo .env"

echo
echo "✓ Pronto: as chaves estão no servidor. Pode avisar o Claude."

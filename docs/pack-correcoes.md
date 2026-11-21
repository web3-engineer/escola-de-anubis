# Pack de correções e implementações

Branch: `claude/noobs-corrections-pack-45390b` · aberto em 2026-11-21

Itens chegam pelo desktop e pelo celular. Cada item recebe um número fixo;
o status anda de `a decidir` → `a fazer` → `em andamento` → `feito` (com o commit).

## Correções

| # | Área | Descrição | Status |
|---|------|-----------|--------|

## Implementações

| # | Área | Descrição | Status |
|---|------|-----------|--------|

## Candidatos (vindos do roadmap do ChatGPT, 2026-11-21)

Cruzados com o código atual. **Já existe** = não precisa entrar no pack.
Tamanho: P (uma tarde), M (precisa de tabela nova ou várias telas), G (projeto à parte / muito conteúdo).

### Já existe hoje (nada a fazer)

- Oráculo: histórico das cartas e nota pessoal por carta → `/ritual/diario`
- Oráculo: conversas salvas → `/oraculo/[id]`
- Oráculo: "interpretação, não previsão" → já está na persona (`lib/oraculo/prompt.ts`)
- Templo: fase da Lua, "Da tribo" (fórum recente), leitura recomendada
- Fórum: ordem cronológica, comentários, denúncias, moderação no admin
- Biblioteca: fontes em cada verbete (teste obriga ter ao menos uma), busca por título/autor/texto
- Selo: mapa astral (Sol, Lua, Ascendente, raios) com interpretação
- Configurações: em `/perfil` (nascimento, avisos, senha, dados)

### Candidatos novos

| # | Área | Ideia | O que já tem | Tam. | Status |
|---|------|-------|--------------|------|--------|
| C1 | Templo | **Retomar estudos**: último livro/capítulo aberto | "Continuar de onde parei" existe por obra, só no aparelho | P | feito (`aa65f11`) — falta conferir no navegador |
| C2 | Templo | **Pergaminho do dia**: frase com autor e fonte, muda todo dia | — (precisa curar as frases) | P | feito (`2b897c7`) — falta conferir no navegador |
| C3 | Templo | **Agenda da Escola**: eventos, aulas, publicações | — (tabela + tela de admin) | M | a decidir |
| C4 | Biblioteca | **Natureza do conteúdo**: selo HISTÓRICO / FILOSÓFICO / TRADICIONAL / SIMBÓLICO / PRÁTICO | — (campo novo nos 12 verbetes e nos livros) | P | feito (`b9681f9`) — falta conferir no navegador |
| C5 | Biblioteca | **Favoritos + lista de leitura + histórico** | progresso só no aparelho | M | a decidir |
| C6 | Biblioteca | **Busca com filtro** por tradição e tipo | busca por texto já existe | P | feito (`44ca4e8`) — falta conferir no navegador |
| C7 | Biblioteca | **Trilhas de conhecimento** (introdutório → aprofundado) | — | M | a decidir |
| C8 | Biblioteca | **Novas tradições**: Gnose, Filosofia antiga, Mitologias, Astrologia | 10 tradições; textos da Gnose já existem | G (conteúdo) | a decidir |
| C9 | Biblioteca | **Novos tipos**: artigos, manuscritos, aulas, bibliografia | verbetes e livros | G | a decidir |
| C10 | Biblioteca | **Marcações e anotações** dentro dos textos | — | G | a decidir |
| C11 | Biblioteca | **Cronologia histórica** interativa | — | G | a decidir |
| C12 | Selo | **Caderno do Estudante**: diário particular | nota por carta no ritual; "caderno" no fórum é público | M | feito (`584248f`) — falta conferir no navegador |
| C13 | Selo | **Progresso, emblemas e certificados** | capítulo do Despertar | G (depende de C7) | a decidir |
| C14 | Oráculo | **Tiragem de 3 cartas** (passado/presente/futuro) e temáticas | só 1 carta por dia | M | a decidir |
| C15 | Oráculo | **Oráculo dos símbolos egípcios** | — | G (conteúdo) | a decidir |
| C16 | Fórum | **Categorias**: Reflexões, Estudos, Experiências, Indicações, Debates | tipos atuais: Relato das 3h, Sonho, Avistamento, Reflexão, Caderno | M (migração) | a decidir |

## Pendências do lote estudo contínuo

- ~~Aplicar a migração `20261121000000_caderno.sql`~~ — aplicada em produção em 2026-11-21 (RLS ligada, 4 policies do dono, `authenticated` com select/insert/delete e update só em `texto`, `anon` sem acesso).
- Rodar `supabase/tests/caderno.test.sql` (pgTAP) num banco local — não rodou: disco do Mac com 2 GB livres, Docker não subiu.
- Conferir no navegador (celular e computador) e o painel com teclado aberto no iPhone.
- Revisar a classificação de natureza (12 verbetes, 10 livros) e as 62 frases do Pergaminho.

## Dúvidas em aberto

- C16: as categorias novas **substituem** os tipos atuais (relato das 3h, sonho, avistamento) ou **somam**?
  Os tipos atuais são a cara da Escola; trocar mexe em todos os posts já publicados.

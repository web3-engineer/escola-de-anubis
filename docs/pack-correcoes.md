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
| C1 | Templo | **Retomar estudos**: último livro/capítulo aberto | "Continuar de onde parei" existe por obra, só no aparelho | P | a decidir |
| C2 | Templo | **Pergaminho do dia**: frase com autor e fonte, muda todo dia | — (precisa curar as frases) | P | a decidir |
| C3 | Templo | **Agenda da Escola**: eventos, aulas, publicações | — (tabela + tela de admin) | M | a decidir |
| C4 | Biblioteca | **Natureza do conteúdo**: selo HISTÓRICO / FILOSÓFICO / TRADICIONAL / SIMBÓLICO / PRÁTICO | — (campo novo nos 12 verbetes e nos livros) | P | a decidir |
| C5 | Biblioteca | **Favoritos + lista de leitura + histórico** | progresso só no aparelho | M | a decidir |
| C6 | Biblioteca | **Busca com filtro** por tradição e tipo | busca por texto já existe | P | a decidir |
| C7 | Biblioteca | **Trilhas de conhecimento** (introdutório → aprofundado) | — | M | a decidir |
| C8 | Biblioteca | **Novas tradições**: Gnose, Filosofia antiga, Mitologias, Astrologia | 10 tradições; textos da Gnose já existem | G (conteúdo) | a decidir |
| C9 | Biblioteca | **Novos tipos**: artigos, manuscritos, aulas, bibliografia | verbetes e livros | G | a decidir |
| C10 | Biblioteca | **Marcações e anotações** dentro dos textos | — | G | a decidir |
| C11 | Biblioteca | **Cronologia histórica** interativa | — | G | a decidir |
| C12 | Selo | **Caderno do Estudante**: diário particular | nota por carta no ritual; "caderno" no fórum é público | M | a decidir |
| C13 | Selo | **Progresso, emblemas e certificados** | capítulo do Despertar | G (depende de C7) | a decidir |
| C14 | Oráculo | **Tiragem de 3 cartas** (passado/presente/futuro) e temáticas | só 1 carta por dia | M | a decidir |
| C15 | Oráculo | **Oráculo dos símbolos egípcios** | — | G (conteúdo) | a decidir |
| C16 | Fórum | **Categorias**: Reflexões, Estudos, Experiências, Indicações, Debates | tipos atuais: Relato das 3h, Sonho, Avistamento, Reflexão, Caderno | M (migração) | a decidir |

## Dúvidas em aberto

- C16: as categorias novas **substituem** os tipos atuais (relato das 3h, sonho, avistamento) ou **somam**?
  Os tipos atuais são a cara da Escola; trocar mexe em todos os posts já publicados.

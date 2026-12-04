# Traços místicos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada caractere digitado no rito desenha o próximo traço de uma figura de geometria sagrada atrás do formulário.

**Architecture:** Geometria pura gera listas ordenadas de traços (paths SVG). Uma contagem pura lê o formulário. Um componente cliente `Tracos` envolve cada formulário do rito, escuta `input` por delegação e desenha a figura em SVG com `motion`.

**Tech Stack:** Next.js 16.4, React 19, `motion` 14, Vitest + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-04-tracos-misticos-design.md`

## Global Constraints

- Nada muda em `Entrada`/`AreaTexto`, validação ou envio; a camada é `aria-hidden` e `pointer-events-none`.
- Números dos paths arredondados a 2 casas (HTML do servidor = navegador).
- `prefers-reduced-motion`: sem animação de traço, sem giro, sem troca de cor.
- Cores: dourado (`--color-ouro`) → rosa → violeta → dourado, faixa estreita; opacidade baixa (figura de fundo).
- Sem dependências novas.

## Review Focus

1. Digitar rápido / colar um texto longo: a figura acompanha sem travar e sem passar do total de traços.
2. Apagar tudo: a figura volta a zero e deixa de estar "fechada".
3. Campo `hidden`, checkbox, botão: não contam.
4. Formulário com duas abas (Recuperar): trocar de aba recalcula a contagem.
5. Celular estreito: a figura não cria rolagem horizontal nem cobre os campos de forma a atrapalhar a leitura.

---

### Task 1: Geometria

**Files:** Create `lib/tracos/figuras.ts`, `lib/tracos/figuras.test.ts`

**Interfaces — Produces:**
- `type NomeFigura = "octograma" | "metatron" | "flor"`
- `type Figura = { tracos: string[]; tamanho: number }` — `tracos` são atributos `d` de path SVG num viewBox `0 0 tamanho tamanho`, na ordem em que se desenham (de dentro para fora / em volta).
- `figura(nome: NomeFigura, simples?: boolean): Figura` — `simples` dá uma versão com menos traços (entrar/recuperar).

- [ ] Testes: cada figura tem `tracos.length > 0` e versão simples com menos traços; mesmo resultado em duas chamadas; nenhum número com mais de 2 casas decimais em nenhum `d`; metatron completo tem 78 linhas entre os 13 centros (+ círculos se incluídos — fixar no teste o número escolhido).
- [ ] Implementar (octograma: círculo em arcos + estrelas {8/3} e {8/2}; metatron: 13 círculos + 78 linhas; flor: 19 círculos em arcos de 60°).
- [ ] `npx vitest run lib/tracos` passa. Commit `feat(rito): geometria dos traços místicos`.

### Task 2: Contagem

**Files:** Create `lib/tracos/contar.ts`, `lib/tracos/contar.test.ts` (jsdom)

**Interfaces — Produces:** `contarLetras(raiz: HTMLElement): number` — soma o comprimento dos `input` de texto (`text`, `password`, `search`, `email`, `tel`, sem `type`) e `textarea` visíveis e habilitados; `date`/`time` preenchidos valem 4; ignora `hidden`, `checkbox`, `radio`, `submit`, desabilitados.

- [ ] Testes cobrindo cada tipo acima e Review Focus 3.
- [ ] Implementar; passar; commit `feat(rito): contagem de letras para os traços`.

### Task 3: Componente e integração

**Files:** Create `components/rito/Tracos.tsx`, `components/rito/Tracos.test.ts`; Modify `components/rito/{FormConvite,FormCredencial,FormEntrar,FormNascimento,Recuperar}.tsx` (envolver)

**Interfaces — Consumes:** Tasks 1–2. **Produces:** `<Tracos figura={NomeFigura} simples?: boolean>{children}</Tracos>`.

- Escuta `input` e `change` no wrapper (e um `MutationObserver` leve ou re-contagem em `focusin` para trocas de aba), conta com `contarLetras`, `fechada = form?.checkValidity()` do primeiro `form` dentro.
- Desenha `min(letras, tracos.length)` traços (ou todos, se fechada) com `motion.path` (`pathLength` 0→1); cor por `linearGradient` animado; cópia girada para o moiré; giro lento quando fechada.
- Reduced motion via `useReducedMotion()` do `motion`.

- [ ] Testes: digitar 5 letras → 5 paths desenhados; apagar → 0; form válido → todos e atributo `data-fechada`; sem `form` não quebra.
- [ ] Implementar e envolver os 5 formulários; tsc, eslint, vitest.
- [ ] Verificar no navegador local (desktop e celular 375px): convite, credencial, nascimento, entrar, recuperar; reduced motion.
- [ ] Commit `feat(rito): traços místicos ao escrever`.

### Task 4: Perguntas do rito

**Files:** Modify `lib/tracos/figuras.ts` (+test), `components/rito/Tracos.tsx` (extrair `FiguraTracos`), `components/rito/FormPerguntas.tsx`; Create `components/rito/FiguraTracos.tsx`, `components/rito/FormPerguntas.test.ts`

**Interfaces — Produces:**
- `seloDasRespostas(respostas: (number | undefined)[]): { tracos: string[]; acesos: boolean[]; tamanho: number }` — 7 arcos + 7×4×2 cordas candidatas + 7 arcos internos; acende arco k e as 2 cordas da opção de k; internos só com as 7 respondidas.
- `<FiguraTracos tracos acesos fechada atraso? pulsar?>` — o SVG atual de `Tracos`, com `acesos: boolean[]`.

- [ ] Testes do selo: nada respondido → nada aceso; resposta k=0 opção 2 acende 3 traços; respostas diferentes → conjuntos diferentes; 7 respostas → internos acesos.
- [ ] Extrair `FiguraTracos` sem mudar o comportamento de `Tracos` (testes de `Tracos` continuam passando).
- [ ] `FormPerguntas`: figura, transição entre perguntas, fio dourado no botão; teste: responder acende a ponta e `data-fechada` com as 7.
- [ ] tsc, eslint, vitest; verificar no navegador; commit `feat(rito): selo geométrico nas sete perguntas`.

### Task 5: Revelação do Selo

**Files:** Modify `lib/tracos/figuras.ts` (+test), `components/rito/Revelacao.tsx`; Create `components/rito/Revelacao.test.ts`

**Interfaces — Produces:** `ceuDoMapa(c: { sol: number; lua: number; asc: number | null; nodo: number; raio: number }): { tracos: string[]; fases: number[]; tamanho: number }` — fase 0 roda (36 traços), 1–4 pontos (2 traços cada; sem Ascendente, nenhum na fase 3), 5 polígono + estrela do raio. Longitude 0° (Áries) à esquerda, sentido anti-horário.

- [ ] Testes: contagens por fase; sem Ascendente; estrela com n pontas para n = 1..7; números arredondados e no quadro.
- [ ] `Revelacao`: fases no ritmo dos atrasos atuais das linhas (0,5 s + i × 0,45 s); fase 5 fecha; menos movimento = completa.
- [ ] Teste do componente com timers falsos; tsc, eslint, vitest; navegador; commit `feat(rito): o céu da pessoa desenhado na revelação do Selo`.

# O Caminho do Desperto — design (2026-11-23)

The owner asked for a redesign with "new player experiences" and said to dive in without a design conversation. The calls below are the builder's, for the owner to check.

## Intent

The 7 chapters of the Mapa do Desperto (spec 2026-11-17, §7.2.2) were a label: the rite set the chapter once and nothing moved it. The Caminho turns them into a path the member walks. Each chapter is a **gate** with three **provas** (practices that use what the Escola already has) and a **Pesagem do Coração** (three reflective questions). Answering them crosses into the next gate. This was also listed as phase 4 of the ritual-diário spec: "Pesagem do Coração e Opus, ligados aos 7 capítulos".

## Anti-goals (from the original spec, kept)

- No points, streaks, ranking or comparison between people. The path is private: only its owner reads it (RLS; not even admins).
- No failure. Nobody is "reproved" at the weighing; the scale levels as the answers are written.
- Practices are self-reported (the member marks them). There's no tracking to prove they did the reading.

## What was built

- **`/caminho`**: the seven gates in a vertical line.
  - The current gate is open, with its theme, the three provas (diamond to mark, link to where it's done) and the weighing button once all three are marked.
  - Crossed gates show the date and the member's own answers, collapsed.
  - Gates before the rite's starting chapter read "vivida antes da Escola".
  - Future gates show only their name.
- **`/caminho/pesagem`**: the three questions with the balance (heart against Maat's feather). The balance tilts 14° and levels as answers arrive. "Atravessar a porta" records the answers and moves `profiles.capitulo` forward one step. The 7th weighing closes the path.
- **Templo**: the old chapter subtitle becomes the "Sua porta" card at the top, showing the seven gates in a row, the provas count and the next step. Pergaminho do Dia moves below the ritual card.
- **Navigation**:
  - Mobile: Perfil now has a button (the member's initial) in the top cluster with Lápis and Sino. Before, Perfil was only reachable from Templo (audit #8).
  - Desktop: the sidebar gets "O Caminho".
- **Data** (`20261123000000_caminho.sql`):
  - `caminho_provas` (owner marks and unmarks).
  - `caminho_travessias` (one per gate; inserted only by `caminho_atravessar`).
  - `caminho_atravessar(de, respostas)` is atomic: it requires `de` to be the current chapter, so a double submit can't skip two gates.
  - Both tables are in the LGPD export.

## Approaches considered

1. **Chosen: self-reported provas plus a written weighing.** It reuses every module, stores little, and keeps the member in charge of their own pace.
2. **Automatic detection of provas** (did they draw a card, write a page, post?). Rejected for now. It's surveillance-flavoured, needs queries across five tables, and reading progress lives only on the device.
3. **XP / levels / badges.** Rejected: it's exactly the engagement mechanics the original spec rules out.

## Builder's calls (owner to review)

- **The text of the 21 provas and 21 questions** in `lib/caminho/portas.ts`. They're the builder's draft, like the tarot cards. Prova `id`s are stored, so they must not change once published.
- **The provas check lives in the Server Action, not in SQL.** Calling the RPC directly grants nothing new, because members can already set `capitulo` on their own profile.
- **Going back a chapter has no UI yet.** If `capitulo` is lowered, travessias ahead of it show as closed until crossed again.
- **The mobile tab bar stays at 5 items.** The Caminho is reached from the Templo card, which is the home screen.

## Not verified

- **The migration and the logged-in pages have not run** against a database; Docker isn't available on the dev machine.
- **Checked visually** with sample data at 375px and 320px: the Templo card, gates, provas and the weighing (the balance levels and the button unlocks at three answers).

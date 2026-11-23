# Mobile layout audit — 2026-11-21

How this was found: a code review of the layout classes, with text widths measured in headless Chrome using the app's own fonts (Cinzel and Cormorant).
**Not yet checked live:** this machine's disk is full, so Docker and the local Supabase would not start. The logged-in pages could not be opened at phone sizes.

Device notes:
- "PWA" means the app installed on an iPhone. `viewportFit: "cover"` and `statusBarStyle: "black-translucent"` make the page draw under the status bar, notch and home indicator.
- Common widths: 320 = iPhone SE with Display Zoom or a small Android; 375 = iPhone SE, 12/13 mini.

## High (fixed 2026-11-22)

Fixes 1–5 are applied. The tab bar and long-text wrapping were measured at 320px in the browser with the compiled CSS. The logged-in pages still need a check on a real phone.

| # | Where | What breaks | Fix |
|---|---|---|---|
| 1 | `app/(app)/layout.tsx:15,24`, `LeitorLivro.tsx:59`, `NovosRelatos.tsx:37` | **No top safe-area anywhere.** In the PWA, the Lápis/Sino buttons (y 8–44), every page title (`pt-10`), and the sticky reader and forum bars all sit under the clock and battery. | Add `env(safe-area-inset-top)` to the button cluster's `top`, to `main`'s `pt`, and to the sticky `top` values. |
| 2 | `components/nav/Navegacao.tsx:75-81` | **The bottom tab bar is wider than small phones.** The 5 tabs with `px-3` need about 371px and cannot shrink. At 320px the **Selo** tab is off-screen and can't be tapped; at 360px it is clipped. | Use `grid grid-cols-5` (or `li flex-1 min-w-0`), `px-1`, and tighter tracking. |
| 3 | `BarraVoz.tsx:12` vs `main pb-28` | **The audio bar covers the end of every chapter**, including the "← anterior / Sumário / próximo →" links: 14px on a normal browser, about 48px in the PWA. | Give the chapter page bottom padding of about `calc(9rem + env(safe-area-inset-bottom))`. |
| 4 | `Post.tsx:32`, `Comentarios.tsx:26`, `Chat.tsx:83,95`, `templo/page.tsx:103`, `NotasSobreIsto.tsx:19`, `selo/caderno/page.tsx:28`, and the name `h1`s in selo, perfil and membro | **Long text never wraps.** No `break-words` or `overflow-wrap` exists anywhere, so one long URL or a long single-word display name (up to 60 characters) makes the whole page scroll sideways. Oráculo answers also show GFM tables with no scroll wrapper. | Add `overflow-wrap:anywhere` on `body` (or `break-words` on these elements). Wrap tables in `MarkdownOraculo` in `overflow-x-auto`. |
| 5 | `PainelCaderno.tsx:175,234` | **The Caderno panel with the keyboard open on a small phone** leaves about 1–2 lines of writing space. | While the keyboard is up, hide the second footer row and status and reduce the padding. |

## Medium (fixed 2026-11-23)

All of these are fixed. Notes:
- **#8, #9 and #14:** page content now starts below the floating buttons on mobile. On desktop, `main` keeps right padding until 1120px wide, so the notebook button doesn't cover the text.
- **#8:** On mobile, Perfil now has its own button (the member's initial) in the top cluster with Lápis and Sino (2026-11-23, O Caminho redesign).
- **Checked in the browser:** the landscape sidebar now scrolls (474px of content in 390px). The ASC label sits inside the wheel's center circle.

| # | Where | What breaks | Fix |
|---|---|---|---|
| 6 | `PainelCaderno.tsx:235` | The footer has no bottom safe-area, so its links sit under the home indicator in the PWA. | `pb-[max(.5rem,env(safe-area-inset-bottom))]` |
| 7 | `oraculo/Chat.tsx:107` | `sticky bottom-20` (80px) is less than the nav height in the PWA (about 98px), so the question box slides under the nav. | `bottom-[calc(5rem+env(safe-area-inset-bottom))]` |
| 8 | `templo/page.tsx:52-53` | The "Perfil" link (y 44–64) touches the Lápis/Sino cluster, and a long greeting runs under it. This is also the **only** way to reach Perfil on mobile, because the nav hides it. | `pr-16` on the `h1`, or move Perfil into the nav or the top cluster. |
| 9 | `biblioteca/v/[slug]/page.tsx:28-30`, `layout.tsx:20` | On mobile the nature badge overlaps the Lápis. On iPad (768–1100px) the desktop Lápis covers the badge and "Original ao lado". | Reserve right padding in the header for the floating button. |
| 10 | `selo/Roda.tsx:76` | The **"ASC" label on the chart wheel is never visible**: it is drawn outside the 0–400 viewBox. At 320px the house numbers render at about 7px. | Move the label inside the ring or enlarge the viewBox. |
| 11 | `PainelCaderno.tsx:247,272-279`, `LeitorLivro.tsx:79-88`, `FiltrosBiblioteca.tsx:23-31`, `Denunciar.tsx`, `Editor.tsx:141` | **Tap targets are too small** (17–28px). The reader's paragraph-action row doesn't wrap (290px needed, 222–277px available), so its buttons break one word per line. | Aim for at least 40px targets, and add `flex-wrap gap-y-1 py-2` to the reader action row. |
| 12 | `forum/Denunciar.tsx:22` | The input is `text-sm` (14px), so **iOS zooms the page** when it gets focus. | `text-base` |
| 13 | `Navegacao.tsx:72` | A phone in landscape (844×390) gets the desktop sidebar. It has no `overflow-y-auto`, so Perfil and Avisos are cut off, and it has no left safe-area, so it sits under the notch. | Add `md:overflow-y-auto` and `pl-[env(safe-area-inset-left)]`, or switch on height as well as width. |
| 14 | `NovosRelatos.tsx:37` | The "N novos relatos" pill sits under the Lápis/Sino cluster at 320px. | Push it below the cluster, or shrink it. |
| 15 | `LeitorLivro.tsx:72` | `scroll-mt-24` is too small in the PWA, so "Continuar de onde parei" lands under the sticky toolbar. | Use `scroll-mt` of about `calc(7rem + env(safe-area-inset-top))`. |
| 16 | `rito/FormNascimento.tsx:103` | The city suggestions (`max-h-64`) can end up behind the keyboard. | `max-h-[35dvh]` plus `scrollIntoView` |

## Low

17. `rito/Revelacao.tsx:34-37`: at 320px, "Nodo Norte" next to "Capricórnio" spills about 20px past the panel border because of `whitespace-nowrap`.
18. `biblioteca/Estante.tsx:10`: at 320px the columns (77px) are narrower than the book's minimum width (84px), so the shelf spacing is uneven.
19. `BarraVoz.tsx:22`: at 320px the status text has only about 50px, so "Próximo capítulo →" is cut off.
20. `forum/Editor.tsx:147`: the file input has no `max-w-full` and may overflow at 320px (needs a check on a real device).
21. `alquimia/candidatura/page.tsx:18`: the nested `max-h-[50vh]` scroller for the terms traps scrolling.
22. `portal/Portal.tsx:17`: the star ornament sits under the status bar in the PWA.

## Checked and fine
- The audio bar and the bottom nav don't overlap (about 4px gap).
- The Caderno panel (z-50) covers the nav and audio bar on purpose.
- All page titles and the Códice cards fit at 320px.

/** Formas que o glossário da Escola (docs/biblioteca/glossario.md) não aceita na tradução, e a forma certa. */
export const PROIBIDOS: { termo: RegExp; use: string }[] = [
  { termo: /\bTot\b/, use: "Thoth" },
  { termo: /\bo Tudo\b/, use: "o Todo" },
  { termo: /\bThrice-Greatest\b/, use: "Três Vezes Grande" },
];

/** Portas de entrada do acervo livre. O padrão procura nos assuntos do catálogo, que são em inglês. */
export const TEMAS = [
  { slug: "ocultismo", nome: "Ocultismo e magia", padrao: "occult|magic|alchem|theosoph|rosicruc|astrolog|witchcraft|spiritualis|kabbal|cabala" },
  { slug: "mitos", nome: "Mitos e lendas", padrao: "mytholog|folklore|legends|fairy tales" },
  { slug: "egito", nome: "Egito antigo", padrao: "egypt" },
  { slug: "filosofia", nome: "Filosofia", padrao: "philosoph|ethics|stoic|metaphysic" },
  { slug: "religioes", nome: "Religiões e espírito", padrao: "relig|buddh|hindu|bible|mystic|tao|islam|theolog" },
  { slug: "poesia", nome: "Poesia", padrao: "poetry|poems|poesia" },
  { slug: "contos", nome: "Contos e romances", padrao: "short stories|contos|romance|fiction|novels" },
] as const;
export const IDIOMAS: Record<string, string> = { pt: "Português", es: "Espanhol", en: "Inglês", fr: "Francês", it: "Italiano" };

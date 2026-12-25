/** Os quatro lugares do céu que giram em volta do círculo do Templo e se ligam entre si. */
export const PORTAIS = [
  { href: "/ressonancia", nome: "Terra", titulo: "O coração da Terra" },
  { href: "/selo", nome: "Mapa", titulo: "Meu Mapa Astral" },
  { href: "/templo/lua", nome: "Lua", titulo: "Fases da Lua" },
  { href: "/templo/calendario", nome: "Calendário", titulo: "Calendário Esotérico" },
] as const;

export type Portal = (typeof PORTAIS)[number]["href"];

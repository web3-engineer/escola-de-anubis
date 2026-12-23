/** Os assuntos que uma pessoa pode pôr no perfil. O nome curto vai para o banco: não mude um que já existe. */
export const INTERESSES = {
  astrologia: "Astrologia",
  tarot: "Tarot",
  egito: "Egito antigo",
  hermetismo: "Hermetismo",
  cabala: "Cabala",
  alquimia: "Alquimia",
  sonhos: "Sonhos",
  meditacao: "Meditação",
  numerologia: "Numerologia",
  ervas: "Ervas e plantas",
  cristais: "Cristais",
  rituais: "Rituais",
  ancestralidade: "Ancestralidade",
  "cristianismo-mistico": "Cristianismo místico",
  energia: "Energia e cura",
  yoga: "Yoga",
  "geometria-sagrada": "Geometria sagrada",
  astronomia: "Astronomia",
  ceu: "Mistérios do céu",
  filosofia: "Filosofia",
  psicologia: "Psicologia",
  historia: "História",
  livros: "Livros",
  arte: "Arte",
  musica: "Música",
  escrita: "Escrita",
  natureza: "Natureza",
} as const;
export type Interesse = keyof typeof INTERESSES;
export const MAX_INTERESSES = 12;
export const MAX_BIO = 300;

const conhecido = (i: string): i is Interesse => Object.hasOwn(INTERESSES, i);

/** Só os que existem, sem repetir, até o limite. */
export const limparInteresses = (lista: string[]): Interesse[] => [...new Set(lista)].filter(conhecido).slice(0, MAX_INTERESSES);

/** Os interesses de alguém para mostrar, com os que também são meus na frente. */
export function mostrarInteresses(dela: string[], meus: string[]): { id: Interesse; nome: string; comum: boolean }[] {
  return limparInteresses(dela)
    .map((id) => ({ id, nome: INTERESSES[id], comum: meus.includes(id) }))
    .sort((a, b) => Number(b.comum) - Number(a.comum));
}

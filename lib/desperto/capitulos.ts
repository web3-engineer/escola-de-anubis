export const CAPITULOS = [
  { n: 1, nome: "O Chamado", tema: "Os sinais começam. As três da manhã deixam de ser acaso." },
  { n: 2, nome: "A Sombra", tema: "O que foi escondido pede para ser visto." },
  { n: 3, nome: "A Travessia", tema: "Morte simbólica. Anúbis pesa o coração e guia pela passagem." },
  { n: 4, nome: "O Renascimento", tema: "Depois do fim, o que volta já não é o mesmo." },
  { n: 5, nome: "A Vontade", tema: "O Nodo Norte e a Verdadeira Vontade: para que você veio." },
  { n: 6, nome: "A Obra", tema: "Alquimia interior: dissolver e coagular, com método." },
  { n: 7, nome: "O Retorno", tema: "Quem atravessou volta para guiar a tribo." },
] as const;

export type NumeroCapitulo = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const capitulo = (n: number) => CAPITULOS[Math.min(7, Math.max(1, n)) - 1];

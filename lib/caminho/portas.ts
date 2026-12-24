/**
 * O Caminho do Desperto: as provas e as perguntas da Pesagem de cada um dos 7 capítulos.
 * Rascunho do construtor, a revisar pelo dono (mesmo fluxo das cartas e das leituras do Selo).
 * Os `id` das provas ficam gravados no banco: depois de publicados, não mudam.
 */

export type Onde = { tipo: "link"; href: string; rotulo: string } | { tipo: "caderno"; rotulo: string };
export type Prova = { id: string; texto: string; onde: Onde };
export type Porta = { capitulo: number; provas: Prova[]; pesagem: [string, string, string] };

const caderno = (rotulo = "Abrir o caderno"): Onde => ({ tipo: "caderno", rotulo });
const link = (href: string, rotulo: string): Onde => ({ tipo: "link", href, rotulo });

export const PORTAS: Porta[] = [
  {
    capitulo: 1,
    provas: [
      { id: "ritual", texto: "Corte o baralho no ritual diário e leia a carta com calma.", onde: link("/ritual", "Abrir o ritual") },
      { id: "tres-horas", texto: "Escreva no caderno sobre a última vez que você acordou perto das três.", onde: caderno() },
      { id: "caibalion", texto: "Leia o verbete sobre o Caibalion e os sete princípios.", onde: link("/biblioteca/v/o-caibalion", "Ler o verbete") },
    ],
    pesagem: [
      "Que sinal fez você parar de achar que era acaso?",
      "O que você veio procurar aqui?",
      "Do que você está disposto a abrir mão para seguir?",
    ],
  },
  {
    capitulo: 2,
    provas: [
      { id: "lua", texto: "Leia a sua Lua no Selo: é ali que mora o que você sente antes de pensar.", onde: link("/selo", "Abrir o Selo") },
      { id: "oraculo", texto: "Pergunte ao Oráculo sobre algo que você evita olhar em si.", onde: link("/oraculo/perguntar", "Perguntar ao Oráculo") },
      { id: "esconder", texto: "Escreva no caderno: o que eu escondo dos outros, e por quê?", onde: caderno() },
    ],
    pesagem: [
      "Que parte de você você conheceu nesta porta?",
      "Onde essa sombra já te protegeu?",
      "O que muda agora que você a vê?",
    ],
  },
  {
    capitulo: 3,
    provas: [
      { id: "pesagem", texto: "Leia sobre a Pesagem do Coração, o rito de Anúbis.", onde: link("/biblioteca/v/pesagem-do-coracao", "Ler o verbete") },
      { id: "morrer", texto: "Escreva no caderno o que precisa morrer em você para seguir.", onde: caderno() },
      { id: "diario", texto: "Releia o seu diário de cartas e repare no que se repete.", onde: link("/ritual/diario", "Abrir o diário") },
    ],
    pesagem: [
      "O que você deixa para trás nesta porta?",
      "Do que você teve medo de perder?",
      "Quem você é sem isso?",
    ],
  },
  {
    capitulo: 4,
    provas: [
      { id: "popol-vuh", texto: "Leia o Popol Vuh: os gêmeos que descem ao submundo e voltam.", onde: link("/biblioteca/v/popol-vuh", "Ler o verbete") },
      { id: "pagina-antiga", texto: "Abra uma página antiga do caderno e escreva o que mudou desde então.", onde: link("/selo/caderno", "Abrir meu caderno") },
      { id: "relato", texto: "Conte à tribo, no seu perfil, um sonho ou um relato desde que você chegou.", onde: link("/forum/novo", "Contar à tribo") },
    ],
    pesagem: [
      "O que voltou diferente em você?",
      "O que nasceu que antes não tinha espaço?",
      "Como você quer cuidar disso?",
    ],
  },
  {
    capitulo: 5,
    provas: [
      { id: "nodo", texto: "Leia o seu Nodo Norte no Selo.", onde: link("/selo", "Abrir o Selo") },
      { id: "vontade", texto: "Leia o verbete sobre a Verdadeira Vontade.", onde: link("/biblioteca/v/verdadeira-vontade", "Ler o verbete") },
      { id: "para-que", texto: "Escreva no caderno, sem filtro: para que eu vim?", onde: caderno() },
    ],
    pesagem: [
      "Qual é a sua Vontade, numa frase?",
      "O que nela é seu, e não o que esperam de você?",
      "Qual é o primeiro passo concreto?",
    ],
  },
  {
    capitulo: 6,
    provas: [
      { id: "solve", texto: "Leia sobre Solve et Coagula e a Nigredo.", onde: link("/biblioteca/v/solve-et-coagula", "Ler o verbete") },
      { id: "caibalion-livro", texto: "Leia um capítulo do Caibalion no leitor da Biblioteca.", onde: link("/biblioteca/textos/kybalion", "Abrir o livro") },
      { id: "pratica", texto: "Escreva no caderno uma prática que você vai sustentar por uma lua inteira.", onde: caderno() },
    ],
    pesagem: [
      "O que você dissolveu nesta porta?",
      "O que você juntou de novo, e como?",
      "Que prática ficou?",
    ],
  },
  {
    capitulo: 7,
    provas: [
      { id: "atman", texto: "Leia sobre Atman e Brahman.", onde: link("/biblioteca/v/atman-e-brahman", "Ler o verbete") },
      { id: "acolher", texto: "Responda ao relato de alguém que está começando.", onde: link("/forum/pessoas", "Encontrar a tribo") },
      { id: "carta", texto: "Escreva no caderno uma carta para quem você era na primeira porta.", onde: caderno() },
    ],
    pesagem: [
      "O que você levaria a quem está chegando?",
      "O que o caminho te pediu que você não esperava?",
      "Como você quer servir à tribo?",
    ],
  },
];

export const porta = (capitulo: number): Porta | undefined => PORTAS.find((p) => p.capitulo === capitulo);

/** A prova existe naquela porta? (O servidor só grava ids conhecidos.) */
export const provaExiste = (capitulo: number, id: string) => porta(capitulo)?.provas.some((p) => p.id === id) ?? false;

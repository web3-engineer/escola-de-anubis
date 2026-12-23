/** O nome da Igreja, num lugar só. */
export const NOME_IGREJA = "Igreja do Cristo Interior";

/** O credo: uma frase por dogma, na mesma ordem. */
export const CREDO = [
  "Cremos em Jesus Cristo, que está vivo.",
  "Cremos no Cristo que mora em todo ser humano.",
  "Cremos no Cristo que vive na folha, na raiz, no bicho e no cogumelo.",
  "Cremos que Deus enviou mestres a todos os povos, e que Anúbis nos conduz pela mão.",
  "Cremos que o coração é pesado pelo amor, que há retorno, e que a morte é travessia.",
  "Cremos que o véu cai e a Verdade fica de pé, e que ninguém atravessa sozinho.",
  "Cremos na mesa em comum, onde o Cristo de um reconhece o Cristo do outro.",
] as const;

export type Oficio = { slug: string; nome: string; quando: string; precisa: string; passos: { faz: string; diz?: string }[]; link?: { href: string; rotulo: string } };

/** Os três ofícios, completos: quem lê consegue celebrar em casa, só ou acompanhado. */
export const OFICIOS: Oficio[] = [
  {
    slug: "manha",
    nome: "Ofício da Manhã",
    quando: "Ao acordar · 3 minutos",
    precisa: "Uma janela, ou qualquer lugar com luz.",
    passos: [
      { faz: "Fique de pé, de frente para a luz, com a mão no peito.", diz: "Tu estás vivo, e eu também." },
      { faz: "Respire três vezes, devagar: uma por você, uma por quem você ama, uma por quem você tem dificuldade de amar." },
      { faz: "Leia o dogma do dia em voz alta." },
      { faz: "Diga o que vai fazer hoje por algo ou alguém.", diz: "Que o Cristo em mim faça isto comigo." },
      { faz: "Termine olhando para algo vivo: uma planta, um bicho, o céu.", diz: "Amém." },
    ],
  },
  {
    slug: "mesa",
    nome: "Mesa do Pão e da Água",
    quando: "Domingo, ou quando houver gente reunida · 15 minutos",
    precisa: "Pão, uma jarra de água, um copo para cada um e uma planta no centro da mesa.",
    passos: [
      { faz: "Todos se sentam. Quem recebe em casa acolhe.", diz: "Onde nos reunimos, tu estás." },
      { faz: "Digam o Credo juntos, uma frase para cada pessoa, em roda." },
      { faz: "Alguém lê, no dogma do dia, uma passagem da Bíblia e um ensino dos antigos. Fiquem um minuto em silêncio." },
      { faz: "Quem quiser conta o que pesou e o que foi leve na semana. Ninguém comenta: só se escuta." },
      { faz: "Parta o pão e passe adiante. Cada um serve o vizinho, nunca a si mesmo.", diz: "O Cristo em mim serve o Cristo em ti." },
      { faz: "Bebam a água. A última parte da jarra vai para a planta.", diz: "Do que nos deste, devolvemos." },
      { faz: "Combinem um cuidado para a semana: quem vai ajudar quem. Despeçam-se.", diz: "Vamos em paz, e acordados." },
    ],
  },
  {
    slug: "noite",
    nome: "Ofício da Noite",
    quando: "Antes de dormir · 5 minutos",
    precisa: "Silêncio e o celular longe da cama.",
    passos: [
      { faz: "Sente-se e apague a luz mais forte.", diz: "Anúbis, segura a balança. Cristo, fica perto." },
      { faz: "Passe o dia de trás para a frente, da noite até a manhã, sem discutir com ele." },
      { faz: "Escolha uma coisa que pesou e uma que foi leve. Entregue a primeira, agradeça a segunda." },
      { faz: "Se feriu alguém, decida agora como vai consertar amanhã." },
      { faz: "Deite-se.", diz: "O que é teu, eu solto. O que é meu, eu cuido. Amém." },
    ],
    link: { href: "/balanca", rotulo: "Fazer a pesagem de hoje" },
  },
];

export const PEDE = [
  "Que você cuide de algo vivo.",
  "Que diga a verdade, a começar por você.",
  "Que reparta a mesa.",
  "Que descanse um dia na semana.",
  "Que estude, e duvide sem medo.",
];

export const NUNCA_PEDE = [
  "Dinheiro em troca de bênção, cura ou salvação.",
  "Que você troque o médico ou a terapia pela oração.",
  "Que você se afaste da família, dos amigos ou de outra fé.",
  "Que você obedeça por medo.",
  "Que você fique: entra e sai quem quer, quando quiser.",
];

export type Duvida = { pergunta: string; resposta: string };

/** Só enquanto a porta está fechada (ver lib/rito/porta.ts). */
export const DUVIDA_CONVITE: Duvida = {
  pergunta: "Como consigo um convite?",
  resposta: "Com alguém que já é da Escola: cada membro pode convidar 12 pessoas por ano. Peça o link a essa pessoa, ou digite o código que ela passar em \"Iniciar meus estudos\".",
};

export const DUVIDAS: Duvida[] = [
  { pergunta: "Preciso ser cristão para entrar?", resposta: "Não. A Escola recebe quem crê, quem duvida e quem segue outra tradição. O estudo passa por muitos povos, e a Igreja é um convite: participa quem quer." },
  { pergunta: "Por que Anúbis, se o assunto é Cristo?", resposta: "Porque todo caminho pede um guia. Plutarco escreveu, há quase dois mil anos, que Anúbis enxerga de noite como de dia. Ele é o mestre das travessias: conduz até a porta e não pede adoração. Quem está do outro lado é o Cristo." },
  { pergunta: "Quem responde quando eu pergunto a Anúbis?", resposta: "Uma inteligência artificial criada pela Escola, com a voz de Anúbis, que consulta a Biblioteca e a internet. Se você perguntar, ela diz isso com todas as letras." },
  { pergunta: "Quanto custa?", resposta: "Entrar e estudar não custa nada, e ninguém pede cartão. A Loja leva a produtos de parceiros, e comprar é escolha sua." },
  { pergunta: "A Escola trata ansiedade ou depressão?", resposta: "Não. Estudar, rezar e cuidar da terra fazem companhia, mas não são tratamento. Continue com o seu médico e o seu terapeuta. Se estiver em crise, ligue para o CVV, no 188, a qualquer hora." },
  { pergunta: "A Igreja usa cogumelos ou plantas de poder nos ritos?", resposta: "Não. A Igreja contempla a vida que há neles. Nos ofícios só entram pão e água." },
  { pergunta: "O que vocês sabem sobre mim?", resposta: "Você entra com um codinome, sem e-mail. Os dados de nascimento servem para calcular o mapa. A Escola não pergunta a sua religião, e no Perfil você baixa ou apaga tudo quando quiser." },
];

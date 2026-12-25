import { signosPossiveis } from "@/lib/astro/certeza";
import { GLIFO_CORPO, GLIFO_SIGNO, grauESigno, NOME_SIGNO, nomesDosSignos } from "@/lib/astro/nomes";
import { signoDe } from "@/lib/astro/signos";
import type { Mapa, Signo } from "@/lib/astro/tipos";
import { luaDoNascimento, portaDoCeu } from "@/lib/desperto/porta";

/** Um momento da revelação do Selo. `fase` é o que acende no céu da pessoa (ver ceuDoMapa). */
export type Revelado = { chave: string; glifo: string; rotulo: string; valor: string; detalhe?: string; texto?: string; fase: number; /** Os signos que esta parte mostra no céu (dois, se a hora faltou e o astro mudava de signo). */ signos?: Signo[] };

export type Leituras = {
  signo: (s: Signo) => { resumo: string; comLua: string; ascendente: string } | null;
  nodo: (s: Signo) => { resumo: string } | null;
  raio: (n: number) => { resumo: string; extra: Record<string, string> } | null;
};

/** O mapa da pessoa em momentos, na ordem em que se revelam. O que depende da hora fica de fora quando ela não foi informada. */
export function montarRevelacoes(mapa: Mapa, capitulo: { n: number; nome: string; tema: string }, ler: Leituras): Revelado[] {
  const { sol, lua } = mapa.corpos;
  const nodo = mapa.nodoNorte;
  const asc = mapa.asc === null ? null : signoDe(mapa.asc);
  const raio = ler.raio(mapa.raios.dominante);
  const casa = (n: number | null) => (n ? ` · casa ${n}` : "");
  /** Sem a hora: signo certo quando o corpo não trocou no dia; senão os dois signos, sem escolher um texto pela pessoa. */
  const luminar = (corpo: "sol" | "lua", texto: string | undefined) => {
    const p = mapa.corpos[corpo];
    const signos = signosPossiveis(mapa, corpo);
    const nome = corpo === "sol" ? "O Sol" : "A Lua";
    if (signos.length > 1) {
      return { signos, valor: nomesDosSignos(signos), detalhe: `${nome} estava trocando de signo no dia em que você nasceu`, texto: "A hora do nascimento diz qual dos dois é o seu. Se um dia descobrir, conte à Escola em Meu Mapa Astral." };
    }
    return { signos: [p.signo], valor: NOME_SIGNO[p.signo], detalhe: mapa.horaConhecida ? grauESigno(p.grau, p.signo) + casa(p.casa) : `${nome} passou o dia inteiro neste signo`, texto };
  };
  return [
    { chave: "sol", glifo: GLIFO_CORPO.sol, rotulo: "O seu Sol", ...luminar("sol", ler.signo(sol.signo)?.resumo), fase: 1 },
    { chave: "lua", glifo: GLIFO_CORPO.lua, rotulo: "A sua Lua", ...luminar("lua", ler.signo(lua.signo)?.comLua), fase: 2 },
    ...(asc ? [{ chave: "asc", glifo: GLIFO_SIGNO[asc.signo], rotulo: "O seu Ascendente", valor: NOME_SIGNO[asc.signo], detalhe: grauESigno(asc.grau, asc.signo), texto: ler.signo(asc.signo)?.ascendente, fase: 3, signos: [asc.signo] }] : []),
    { chave: "nodo", glifo: "☊", rotulo: "A sua missão", valor: `Nodo Norte em ${NOME_SIGNO[nodo.signo]}`, detalhe: grauESigno(nodo.grau, nodo.signo) + casa(nodo.casa), texto: ler.nodo(nodo.signo)?.resumo.replace(/^Missão:\s*(\p{L})/u, (_, l: string) => l.toUpperCase()), fase: 4, signos: [nodo.signo] },
    { chave: "raio", glifo: "✶", rotulo: "O seu raio", valor: `${mapa.raios.dominante}º Raio`, detalhe: raio?.extra.nome || undefined, texto: raio?.resumo, fase: 5 },
    { chave: "capitulo", glifo: "☥", rotulo: "A porta em que você está", valor: capitulo.nome, detalhe: capitulo.n === portaDoCeu(mapa) ? `A Lua ${luaDoNascimento(mapa)} do seu nascimento abre a porta ${capitulo.n} de 7` : `Porta ${capitulo.n} de 7`, texto: capitulo.tema, fase: 5 },
  ];
}

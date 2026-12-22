import { GLIFO_CORPO, GLIFO_SIGNO, grauESigno, NOME_SIGNO } from "@/lib/astro/nomes";
import { signoDe } from "@/lib/astro/signos";
import type { Mapa, Signo } from "@/lib/astro/tipos";

/** Um momento da revelação do Selo. `fase` é o que acende no céu da pessoa (ver ceuDoMapa). */
export type Revelado = { chave: string; glifo: string; rotulo: string; valor: string; detalhe?: string; texto?: string; fase: number };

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
  return [
    { chave: "sol", glifo: GLIFO_CORPO.sol, rotulo: "O seu Sol", valor: NOME_SIGNO[sol.signo], detalhe: grauESigno(sol.grau, sol.signo) + casa(sol.casa), texto: ler.signo(sol.signo)?.resumo, fase: 1 },
    {
      chave: "lua",
      glifo: GLIFO_CORPO.lua,
      rotulo: "A sua Lua",
      valor: NOME_SIGNO[lua.signo],
      detalhe: mapa.horaConhecida ? grauESigno(lua.grau, lua.signo) + casa(lua.casa) : "Aproximada: sem a hora, ela pode mudar de signo",
      texto: ler.signo(lua.signo)?.comLua,
      fase: 2,
    },
    ...(asc ? [{ chave: "asc", glifo: GLIFO_SIGNO[asc.signo], rotulo: "O seu Ascendente", valor: NOME_SIGNO[asc.signo], detalhe: grauESigno(asc.grau, asc.signo), texto: ler.signo(asc.signo)?.ascendente, fase: 3 }] : []),
    { chave: "nodo", glifo: "☊", rotulo: "A sua missão", valor: `Nodo Norte em ${NOME_SIGNO[nodo.signo]}`, detalhe: grauESigno(nodo.grau, nodo.signo) + casa(nodo.casa), texto: ler.nodo(nodo.signo)?.resumo.replace(/^Missão:\s*(\p{L})/u, (_, l: string) => l.toUpperCase()), fase: 4 },
    { chave: "raio", glifo: "✶", rotulo: "O seu raio", valor: `${mapa.raios.dominante}º Raio`, detalhe: raio?.extra.nome || undefined, texto: raio?.resumo, fase: 5 },
    { chave: "capitulo", glifo: "☥", rotulo: "O capítulo em que você está", valor: capitulo.nome, detalhe: `Capítulo ${capitulo.n} do despertar`, texto: capitulo.tema, fase: 5 },
  ];
}

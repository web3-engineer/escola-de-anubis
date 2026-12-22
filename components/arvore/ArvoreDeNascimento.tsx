import Link from "next/link";
import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { ArvoreViva, type Esfera } from "@/components/arvore/ArvoreViva";
import { ACENDE_NA_PORTA, caminhoAceso, caminhoDoSigno, SEFIROT, sefira, sefirotAcesas, type Caminho } from "@/lib/arvore/arvore";
import { nascimentoHebraico, type Nascimento } from "@/lib/arvore/hebraico";
import { nomesDoNascimento } from "@/lib/arvore/nomes72";
import { signosPossiveis } from "@/lib/astro/certeza";
import { NOME_CORPO, NOME_SIGNO, nomesDosSignos } from "@/lib/astro/nomes";
import type { Corpo, Mapa, Signo } from "@/lib/astro/tipos";
import { lerMes, lerSefira } from "@/lib/conteudo/arvore";
import { lerSigno } from "@/lib/conteudo/astro";
import { capitulo as dadosCapitulo } from "@/lib/desperto/capitulos";
import { romano } from "@/lib/ritual/romano";

/** O nosso Sefer Yetzirah numera os meses a partir de 5-5 (Áries), na ordem do zodíaco. */
const PASSAGEM: Record<Signo, number> = { aries: 5, touro: 6, gemeos: 7, cancer: 8, leao: 9, virgem: 10, libra: 11, escorpiao: 12, sagitario: 13, capricornio: 14, aquario: 15, peixes: 16 };

const Origem = ({ children }: { children: ReactNode }) => <p className="font-sans text-sm text-cinza">Origem: {children}</p>;
const Pratica = ({ children }: { children: ReactNode }) => <p className="border-l-2 border-ouro/60 pl-4 text-[1.3rem] italic">{children}</p>;
const Texto = ({ children }: { children: string }) => <ReactMarkdown>{children}</ReactMarkdown>;

/** O que a Árvore mostra a esta pessoa hoje. Só as esferas acesas são montadas: o que está apagado nem chega ao navegador. */
export function montarArvore(mapa: Mapa, nascimento: Nascimento, capitulo: number): { acesas: number[]; meus: number[]; esferas: Esfera[] } {
  const acesas = sefirotAcesas(capitulo);
  // Na ordem de leitura: a luz mais nova primeiro.
  const ordem = [...acesas].reverse();
  const planetas = ordem.flatMap((n) => sefira(n).planeta ?? []);
  const meus = new Set<number>();
  // O primeiro planeta de cada signo conta o signo; os outros só apontam para ele. Sem a hora, signo incerto não escolhe caminho.
  const quemConta = new Map<Signo, Corpo>();
  for (const p of planetas) {
    const [s, outro] = signosPossiveis(mapa, p);
    if (outro) continue;
    meus.add(caminhoDoSigno(s!).n);
    if (!quemConta.has(s!)) quemConta.set(s!, p);
  }

  const descreverCaminho = (c: Caminho) =>
    caminhoAceso(c, acesas)
      ? `a letra **${c.nome}** (${c.letra}), o caminho entre ${sefira(c.de).nome} e ${sefira(c.para).nome}, da carta ${c.arcano}. Ele brilha na sua Árvore.`
      : `a letra **${c.nome}** (${c.letra}). O caminho dela ainda está apagado na sua Árvore.`;

  const textoDoPlaneta = (p: Corpo) => {
    const signos = signosPossiveis(mapa, p);
    const abre = `**No seu céu:** ${NOME_CORPO[p]} em ${nomesDosSignos(signos)}.`;
    if (signos.length > 1) return `${abre} O astro trocava de signo naquele dia, e só a hora do nascimento diz qual é o seu.`;
    const s = signos[0]!;
    const primeiro = quemConta.get(s);
    if (primeiro && primeiro !== p) return `${abre} É o mesmo signo de ${NOME_CORPO[primeiro]}, e o mesmo caminho: ${caminhoDoSigno(s).nome} (${caminhoDoSigno(s).letra}).`;
    return `${abre} ${lerSigno(s)?.resumo ?? ""}\n\n**O caminho deste signo:** ${descreverCaminho(caminhoDoSigno(s))}`;
  };

  const esferas = ordem.map((n): Esfera => {
    const s = sefira(n);
    const le = lerSefira(s.slug)!;
    const golden = <Origem>{s.planeta ? "o planeta" : "o zodíaco"} nesta esfera vem da Golden Dawn, fim do século XIX.</Origem>;
    const meio = s.planeta ? [<PorPartes key="ceu" texto={textoDoPlaneta(s.planeta)} fim={golden} />] : n === 10 ? [<Mes key="mes" nascimento={nascimento} />] : n === 1 ? [<Nome key="nome" nascimento={nascimento} />] : [];
    return {
      n,
      rotulo: s.planeta ? `${s.nome} · ${s.sentido}` : s.sentido,
      titulo: s.planeta ? `${NOME_CORPO[s.planeta]} em ${nomesDosSignos(signosPossiveis(mapa, s.planeta))}` : s.nome,
      momentos: [<PorPartes key="esfera" texto={le.texto} fim={n === 2 ? golden : undefined} />, ...meio, <Pratica key="pratica">{le.pratica}</Pratica>],
    };
  });
  return { acesas, meus: [...meus], esferas };
}

/** Cada parágrafo é um filho direto do momento, para chegar no seu tempo. */
function PorPartes({ texto, fim }: { texto: string; fim?: ReactNode }) {
  return (
    <>
      {texto.split("\n\n").map((p) => <div key={p}><Texto>{p}</Texto></div>)}
      {fim}
    </>
  );
}

/** O mapa natal lido na Árvore da Vida, aceso porta a porta. */
export function ArvoreDeNascimento({ mapa, nascimento, capitulo }: { mapa: Mapa; nascimento: Nascimento; capitulo: number }) {
  const { acesas, meus, esferas } = montarArvore(mapa, nascimento, capitulo);
  const proxima = capitulo < 7 ? capitulo + 1 : null;
  const quando = Object.fromEntries(
    Object.entries(ACENDE_NA_PORTA).flatMap(([p, ns]) => ns.filter((n) => !acesas.includes(n)).map((n) => [n, `porta ${romano(Number(p))}, ${dadosCapitulo(Number(p)).nome}`])),
  );
  return (
    <article>
      <header className="text-center">
        <p className="font-titulo text-sm tracking-[0.22em] text-bronze">ÁRVORE DE NASCIMENTO</p>
        <h1 className="mt-2 font-titulo text-[1.7rem] tracking-[0.04em] text-ouro">{acesas.length === SEFIROT.length ? "A Árvore inteira" : "Ela se acende aos poucos"}</h1>
      </header>
      <div className="mt-4"><ArvoreViva acesas={acesas} meus={meus} esferas={esferas} quando={quando} proximas={proxima ? ACENDE_NA_PORTA[proxima]! : []} /></div>

      <footer className="mt-10 space-y-4 border-t border-bronze/25 pt-6 text-sm leading-relaxed text-cinza">
        {proxima && (
          <p className="text-center">
            A próxima luz se acende na porta {romano(proxima)}, {dadosCapitulo(proxima).nome}.{" "}
            <Link href="/caminho" className="text-ouro underline-offset-4 hover:underline">Ir ao Caminho</Link>
          </p>
        )}
        <details>
          <summary className="cursor-pointer py-1 text-center hover:text-pergaminho">De onde vem esta Árvore</summary>
          <p className="mt-3">
            Ela é da cabala hermética, a do ocultismo europeu, e não da Cabala judaica, que é uma tradição religiosa viva. Juntar o mapa natal, a letra do mês e os Nomes numa só leitura, e acendê-la em sete portas, é uma escolha da Escola. É símbolo para estudo, não previsão.{" "}
            <Link href="/biblioteca/v/arvore-da-vida" className="text-ouro underline-offset-4 hover:underline">Ler sobre a Árvore da Vida</Link>
          </p>
        </details>
      </footer>
    </article>
  );
}

/** A letra do mês hebraico de nascimento. */
function Mes({ nascimento }: { nascimento: Nascimento }) {
  const { datas, diaCerto } = nascimentoHebraico(nascimento);
  return (
    <>
      {datas.map((d) => {
        const c = caminhoDoSigno(d.signo);
        return (
          <div key={d.mes} className="text-center">
            <p aria-hidden className="text-[4rem] leading-none text-ouro">{c.letra}</p>
            <h3 className="mt-3 font-titulo text-[1.1rem] text-ouro">{c.nome}, a letra de {d.mes}</h3>
            <p className="mt-1 font-sans text-sm text-cinza">
              {diaCerto ? `Você chegou em ${d.dia} de ${d.mes} de ${d.ano}` : `Você chegou no mês de ${d.mes} de ${d.ano}`}, no calendário hebraico. O signo deste mês é {NOME_SIGNO[d.signo]}.
            </p>
            <p className="mt-3 text-left">{lerMes(d.signo)}</p>
          </div>
        );
      })}
      <div className="space-y-2 font-sans text-sm text-cinza">
        {datas.length > 1 && <p>O dia hebraico começa ao pôr do sol, e naquela noite o mês virava. Só a hora do nascimento diz qual dos dois é o seu.</p>}
        <p>O mês hebraico segue a Lua; por isso o signo dele pode não ser o do seu Sol.</p>
        <p>
          Origem: letra, mês e signo estão no{" "}
          <Link href={`/biblioteca/textos/sefer-yetzirah#5-${PASSAGEM[datas[0]!.signo]}`} className="text-ouro underline-offset-4 hover:underline">Sefer Yetzirah, 5</Link>. O tom da chegada é leitura da Escola.
        </p>
      </div>
    </>
  );
}

/** O Nome do quinário do Sol, entregue só no alto da Árvore. */
function Nome({ nascimento }: { nascimento: Nascimento }) {
  const nomes = nomesDoNascimento(nascimento);
  return (
    <>
      <div className="text-center">
        <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa uppercase">{nomes.length > 1 ? "Dois Nomes possíveis" : "O Nome da sua chegada"}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-10">
          {nomes.map((n) => (
            <div key={n.n}>
              <p lang="he" dir="rtl" className="text-[3.4rem] leading-none tracking-[0.12em] text-ouro">{n.trigrama}</p>
              <p className="mt-3 text-xl text-pergaminho">{n.nome}</p>
              <p className="font-sans text-sm text-cinza">{n.n}º de 72</p>
            </div>
          ))}
        </div>
        {nomes.length > 1 && <p className="mt-4 font-sans text-sm text-cinza">O Sol passava de um ao outro naquele dia, e só a hora diz qual é o seu.</p>}
      </div>
      <p>
        Os 72 Nomes nascem de três versículos do Êxodo, os da travessia do mar: cada um tem 72 letras, e lidos juntos formam 72 grupos de três. Quem os estuda não os usa como amuleto. Olha para as três letras, em silêncio, e deixa que elas olhem de volta.
      </p>
      <Origem>os trigramas são da tradição judaica medieval; ligá-los ao grau do Sol no nascimento é de Lenain, ocultista francês, em 1823.</Origem>
    </>
  );
}

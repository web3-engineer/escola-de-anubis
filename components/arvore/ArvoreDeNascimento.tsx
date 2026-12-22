import Link from "next/link";
import type { ReactNode } from "react";
import { Arvore } from "@/components/arvore/Arvore";
import { Leitura } from "@/components/selo/Leitura";
import { caminhoAceso, caminhoDoSigno, SEFIROT, sefira, sefirotAcesas, type Caminho } from "@/lib/arvore/arvore";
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

const Origem = ({ children }: { children: ReactNode }) => <p className="mt-4 text-sm text-cinza">Origem: {children}</p>;

/** O mapa natal lido na Árvore da Vida, aceso porta a porta. O que ainda está apagado nem chega ao navegador. */
export function ArvoreDeNascimento({ mapa, nascimento, capitulo }: { mapa: Mapa; nascimento: Nascimento; capitulo: number }) {
  const acesas = sefirotAcesas(capitulo);
  const planetas = SEFIROT.flatMap((s) => (s.planeta && acesas.includes(s.n) ? [s.planeta] : []));
  // Só brilha o que é certo: sem a hora, um planeta que trocava de signo naquele dia não escolhe caminho.
  const certos = planetas.map((p) => signosPossiveis(mapa, p)).filter((s) => s.length === 1).map((s) => s[0]!);
  const meus = [...new Set(certos.map((s) => caminhoDoSigno(s).n))];
  // Na ordem de leitura: o primeiro planeta de cada signo conta o signo; os outros só apontam para ele.
  const ordem = [...acesas].reverse();
  const quemConta = new Map<Signo, Corpo>();
  for (const p of ordem.flatMap((n) => sefira(n).planeta ?? [])) {
    const [s, outro] = signosPossiveis(mapa, p);
    if (!outro && !quemConta.has(s!)) quemConta.set(s!, p);
  }
  const proxima = capitulo < 7 ? capitulo + 1 : null;
  const completa = acesas.length === SEFIROT.length;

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

  return (
    <article>
      <header className="text-center">
        <p className="font-titulo text-sm tracking-[0.22em] text-bronze">ÁRVORE DE NASCIMENTO</p>
        <h1 className="mt-2 font-titulo text-[1.8rem] tracking-[0.04em] text-ouro">{completa ? "A Árvore inteira" : "Ela se acende aos poucos"}</h1>
        <p className="mt-2 font-leitura text-lg text-pergaminho/95 italic">
          {completa ? "Do Reino à Coroa, o seu céu em dez esferas." : "O seu céu, lido na Árvore da Vida. Cada porta do Caminho acende uma parte."}
        </p>
      </header>
      <div className="my-8"><Arvore acesas={acesas} meus={meus} /></div>

      {proxima && (
        <p className="mb-8 text-center text-sm text-cinza">
          A próxima luz se acende na porta {romano(proxima)}, {dadosCapitulo(proxima).nome}.{" "}
          <Link href="/caminho" className="text-ouro underline-offset-4 hover:underline">Ir ao Caminho</Link>
        </p>
      )}

      {/* A luz mais nova primeiro: é ela que a pessoa veio ler. */}
      {ordem.map((n) => {
        const s = sefira(n);
        const le = lerSefira(s.slug);
        return (
          <div key={n} id={s.slug} className="scroll-mt-20">
            <Leitura
              rotulo={s.planeta ? `${s.nome} · ${s.sentido}` : s.sentido}
              titulo={s.planeta ? `${NOME_CORPO[s.planeta]} em ${nomesDosSignos(signosPossiveis(mapa, s.planeta))}` : s.nome}
              texto={[le?.texto, s.planeta && textoDoPlaneta(s.planeta)].filter(Boolean).join("\n\n") || undefined}
            >
              {le?.pratica && <p className="mt-5 border-l-2 border-ouro/60 pl-4 font-leitura text-lg text-pergaminho/95">{le.pratica}</p>}
              {n === 10 && <Mes nascimento={nascimento} />}
              {n === 1 && <Nome nascimento={nascimento} />}
              {n !== 10 && n !== 1 && <Origem>{s.planeta ? "o planeta" : "o zodíaco"} nesta esfera vem da Golden Dawn, fim do século XIX.</Origem>}
            </Leitura>
          </div>
        );
      })}

      <section className="border-t border-bronze/25 py-8 text-sm leading-relaxed text-cinza">
        <p>
          Esta Árvore é da cabala hermética, a do ocultismo europeu, e não da Cabala judaica, que é uma tradição religiosa viva. Juntar o mapa natal, a letra do mês e os Nomes numa só leitura, e acendê-la em sete portas, é uma escolha da Escola. É símbolo para estudo, não previsão.{" "}
          <Link href="/biblioteca/v/arvore-da-vida" className="text-ouro underline-offset-4 hover:underline">Ler sobre a Árvore da Vida</Link>
        </p>
      </section>
    </article>
  );
}

/** A letra do mês hebraico de nascimento. */
function Mes({ nascimento }: { nascimento: Nascimento }) {
  const { datas, diaCerto } = nascimentoHebraico(nascimento);
  return (
    <div className="mt-8 space-y-6">
      {datas.map((d) => {
        const c = caminhoDoSigno(d.signo);
        return (
          <div key={d.mes} className="flex items-start gap-5">
            <span aria-hidden className="w-12 shrink-0 text-center text-[3rem] leading-none text-ouro">{c.letra}</span>
            <div className="min-w-0">
              <h3 className="font-titulo text-[1.1rem] text-ouro">{c.nome}, a letra de {d.mes}</h3>
              <p className="mt-0.5 text-sm text-cinza">
                {diaCerto ? `Você chegou em ${d.dia} de ${d.mes} de ${d.ano}` : `Você chegou no mês de ${d.mes} de ${d.ano}`}, no calendário hebraico. O signo deste mês é {NOME_SIGNO[d.signo]}.
              </p>
              <p className="mt-3 font-leitura text-[1.18rem] leading-relaxed text-pergaminho/95">{lerMes(d.signo)}</p>
              <p className="mt-3 text-sm text-cinza">
                Origem: letra, mês e signo estão no{" "}
                <Link href={`/biblioteca/textos/sefer-yetzirah#5-${PASSAGEM[d.signo]}`} className="text-ouro underline-offset-4 hover:underline">Sefer Yetzirah, 5</Link>. O tom da chegada é leitura da Escola.
              </p>
            </div>
          </div>
        );
      })}
      {datas.length > 1 && <p className="text-sm text-cinza">O dia hebraico começa ao pôr do sol, e naquela noite o mês virava. Só a hora do nascimento diz qual dos dois é o seu.</p>}
      <p className="text-sm text-cinza">O mês hebraico segue a Lua; por isso o signo dele pode não ser o do seu Sol.</p>
    </div>
  );
}

/** O Nome do quinário do Sol, entregue só no alto da Árvore. */
function Nome({ nascimento }: { nascimento: Nascimento }) {
  const nomes = nomesDoNascimento(nascimento);
  return (
    <div className="mt-8 text-center">
      <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa uppercase">{nomes.length > 1 ? "Dois Nomes possíveis" : "O Nome da sua chegada"}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-10">
        {nomes.map((n) => (
          <div key={n.n}>
            <p lang="he" dir="rtl" className="text-[3rem] leading-none tracking-[0.12em] text-ouro">{n.trigrama}</p>
            <p className="mt-3 font-leitura text-xl text-pergaminho">{n.nome}</p>
            <p className="text-sm text-cinza">{n.n}º de 72</p>
          </div>
        ))}
      </div>
      {nomes.length > 1 && <p className="mt-4 text-sm text-cinza">O Sol passava de um ao outro naquele dia, e só a hora diz qual é o seu.</p>}
      <p className="mt-5 text-left font-leitura text-[1.18rem] leading-relaxed text-pergaminho/95">
        Os 72 Nomes nascem de três versículos do Êxodo, os da travessia do mar: cada um tem 72 letras, e lidos juntos formam 72 grupos de três. Quem os estuda não os usa como amuleto. Olha para as três letras, em silêncio, e deixa que elas olhem de volta.
      </p>
      <div className="text-left"><Origem>os trigramas são da tradição judaica medieval; ligá-los ao grau do Sol no nascimento é de Lenain, ocultista francês, em 1823.</Origem></div>
    </div>
  );
}

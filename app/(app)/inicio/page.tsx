import { MoonPhase } from "astronomy-engine";
import { cookies } from "next/headers";
import Image from "next/image";
import type { ReactNode } from "react";
import { CruzViva } from "@/components/igreja/CruzViva";
import { AnelDasPortas } from "@/components/landing/AnelDasPortas";
import { Astrolabio } from "@/components/landing/Astrolabio";
import { LuzDoCristal } from "@/components/landing/LuzDoCristal";
import { PASSOS } from "@/components/landing/passos";
import { Sala } from "@/components/landing/Sala";
import { GloboVivo } from "@/components/ressonancia/GloboVivo";
import { OQueE } from "@/components/ressonancia/OQueE";
import { OuvirTerra } from "@/components/ressonancia/TocadorDaTerra";
import { MarcarGuia } from "@/components/aberta/Marcas";
import { DesenhoLua } from "@/components/templo/DesenhoLua";
import { BotaoLink } from "@/components/ui/Botao";
import { listarObras } from "@/lib/biblioteca/carregar";
import { GUIA_VISTO } from "@/lib/guia";
import { lerAgora } from "@/lib/ressonancia/disco";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Como funciona a Escola" };

const DIA = [
  { titulo: "Consulte o Oráculo", texto: "Escolha uma carta entre as estrelas e pergunte a Anúbis o que quiser. Ele responde e devolve outra pergunta.", href: "/oraculo", ir: "Abrir o Oráculo" },
  { titulo: "Leia um trecho", texto: "Escolha um livro e leia, ou peça para uma das vozes da Escola ler para você.", href: "/biblioteca", ir: "Abrir a Biblioteca" },
  { titulo: "Anote o que acendeu", texto: "O lápis abre o seu caderno. Só você o lê, e cada nota fica ligada ao trecho ou à carta de onde ela veio.", href: "/templo", ir: "Ver o seu dia no Templo" },
];

const PERGUNTAS = [
  { p: "Por onde eu começo?", r: "Pelo Templo. Todo dia ele mostra três passos pequenos: o estudo, a carta e os cuidados do dia. Fez os três, o dia está completo." },
  { p: "Como passo de uma porta para outra?", r: "Cada porta pede três provas. Quando as três estão feitas, a Balança se abre no seu Perfil: você pesa o coração e atravessa. Não existe prazo." },
  { p: "Quem vê o que eu escrevo?", r: "O caderno é só seu. No Fórum, o que você publica é visto pelos membros. No Perfil você escolhe o que os outros enxergam de você." },
  { p: "Como chamo alguém para a Escola?", r: "Em Meus convites. O seu link leva a pessoa direto à porta." },
  { p: "Onde encontro esta página de novo?", r: "No menu, em Como funciona." },
];

export default async function Inicio() {
  const [s, terra] = await Promise.all([exigirMembro(), lerAgora()]);
  const guiaVisto = (await cookies()).has(GUIA_VISTO);
  const obras = listarObras();
  const capas = ["ecos-da-gnose-01", "kybalion", "numeros-westcott", "textos-taoistas", "ecos-da-gnose-02"].map((c) => obras.find((o) => o.obra === c)).filter((o) => o?.capa);

  return (
    <div className="guia space-y-20">
      {!guiaVisto && <MarcarGuia />}
      <LuzDoCristal />
      <header className="guia-topo relative text-center">
        <Image src="/arte/anubis-guardiao.webp" alt="Anúbis de frente, com o cajado aceso" width={1122} height={1402} preload sizes="(min-width: 768px) 30rem, 92vw" className="guia-anubis mx-auto h-auto w-[min(92vw,29rem)]" />
        <div className="cristal relative -mt-44 px-6 py-7 md:px-10">
          <h1 className="font-titulo text-[clamp(1.8rem,7.4vw,2.8rem)] leading-[1.08] text-balance">Esta Escola é sua, {s.perfil.nome_exibicao}</h1>
          <p className="mx-auto mt-3 max-w-[38ch] font-leitura text-[1.35rem] leading-snug text-balance">Anúbis é o professor. Veja em dois minutos o que há em cada sala e por onde começar.</p>
          <div className="mt-5"><BotaoLink href="/templo">Entrar no Templo</BotaoLink></div>
        </div>
      </header>

      <section aria-labelledby="dia">
        <Titulo id="dia">O seu dia aqui, em três gestos</Titulo>
        <ol className="mt-6 divide-y divide-bronze/25 border-y border-bronze/25">
          {DIA.map((d, i) => (
            <li key={d.titulo} className="grid grid-cols-[2.6rem_1fr] gap-x-3 py-5">
              <span aria-hidden className="font-titulo text-[2.2rem] leading-none text-ouro">{i + 1}</span>
              <div>
                <h3 className="font-titulo text-[1.25rem]">{d.titulo}</h3>
                <p className="mt-1 font-leitura text-[1.25rem] leading-snug text-pergaminho/95">{d.texto}</p>
                <BotaoLink href={d.href} variante="sutil" className="mt-3">{d.ir}</BotaoLink>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="salas">
        <Titulo id="salas">As salas da Escola</Titulo>
        <p className="mt-2 font-leitura text-[1.25rem] text-pergaminho/95">Toque numa delas para entrar.</p>
        <div className="mt-6 grid gap-5 md:grid-cols-6">
          <Sala href="/oraculo" className="md:col-span-3" titulo="Oráculo" texto="A conversa com Anúbis e a carta de cada dia."><Olho /></Sala>
          <Sala href="/forum" className="md:col-span-3" titulo="Fórum" texto="A tribo: publicações, aulas e lives, só para membros.">
            <div className="sala-falas font-titulo">{["Sonhos", "Relatos", "Aulas"].map((f) => <span key={f} className="cristal">{f}</span>)}</div>
          </Sala>
          <Sala href="/biblioteca" className="md:col-span-6" titulo="Biblioteca" texto={`${obras.length} obras traduzidas para ler ou ouvir, e um lugar para os seus próprios livros.`}>
            <div className="sala-livros">{capas.map((o) => <Image key={o!.obra} src={o!.capa!} alt="" width={320} height={460} sizes="11rem" />)}</div>
          </Sala>
          <Sala href="/selo" className="md:col-span-3" titulo="Mapa astral" texto="O céu do minuto em que você nasceu e o que ele diz do seu caminho."><Astrolabio className="h-56 w-auto" /></Sala>
          <Sala href="/templo/lua" className="md:col-span-3" titulo="Lua" texto="A fase de agora e o que ela pede."><DesenhoLua angulo={MoonPhase(new Date())} className="sala-lua h-48 w-48" /></Sala>
          <Sala href="/igreja" className="md:col-span-3" titulo="Igreja" texto="Sete dogmas, ofícios e dias santos. Participa quem quer."><CruzViva relevo className="h-60 w-auto" /></Sala>
          <Sala href="/recomendacoes" className="md:col-span-3" titulo="Recomendações" texto="O que a tribo faz e vende, e o que a Escola indica para a sua prática.">
            <Image src="/arte/cartoes/baralhos.webp" alt="" width={248} height={156} sizes="16rem" className="h-auto w-64 rounded-xl" />
          </Sala>
        </div>
      </section>

      <section aria-labelledby="caminho">
        <Titulo id="caminho">Como se aprende</Titulo>
        <ol className="mt-44 grid gap-y-44 md:grid-cols-3 md:gap-x-4">
          {PASSOS.map((p, i) => (
            <li key={p.titulo} className="cristal passo flex flex-col px-5 pt-40 pb-7 text-center">
              <div className="passo-peca" aria-hidden>{p.peca}</div>
              <h3 className="font-titulo text-[1.3rem] leading-tight">{i + 1}. {p.titulo}</h3>
              <p className="mx-auto mt-2 max-w-[26ch] text-balance font-leitura text-[1.2rem] leading-snug text-pergaminho/95">{p.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="portas">
        <Titulo id="portas">As sete portas</Titulo>
        <p className="mt-2 mb-8 max-w-[56ch] font-leitura text-[1.25rem] leading-snug text-pergaminho/95">O seu caminho vai do Chamado ao Retorno. Toque numa porta para saber do que ela trata.</p>
        <AnelDasPortas />
        <div className="mt-6"><BotaoLink href="/caminho" variante="sutil">Ver em que porta estou</BotaoLink></div>
      </section>

      <section aria-label="O coração da Terra">
        <GloboVivo inicial={terra} className="mx-auto mb-2 max-w-[26rem]" />
        <OQueE titulo="A Terra tem um coração, e dá para ouvir" />
        <p className="mt-5 mb-6 font-leitura text-[1.25rem] leading-snug text-pergaminho/95">A Escola lê essa batida e a transforma em música, com os raios que estão caindo neste momento.</p>
        <OuvirTerra />
      </section>

      <section aria-labelledby="perguntas">
        <Titulo id="perguntas">Perguntas de quem chega</Titulo>
        <div className="mt-5 divide-y divide-bronze/25 border-y border-bronze/25">
          {PERGUNTAS.map((q) => (
            <details key={q.p} className="abre">
              <summary className="flex items-center justify-between gap-6 py-4 text-[1.15rem] text-pergaminho">
                <span>{q.p}</span>
                <span aria-hidden className="abre-sinal text-2xl leading-none text-ouro">+</span>
              </summary>
              <p className="max-w-[62ch] pb-5 font-leitura text-[1.25rem] leading-snug text-pergaminho/95">{q.r}</p>
            </details>
          ))}
        </div>
        <div className="mt-10 text-center"><BotaoLink href="/templo">Entrar no Templo</BotaoLink></div>
      </section>
    </div>
  );
}

const Titulo = ({ id, children }: { id: string; children: ReactNode }) => <h2 id={id} className="font-titulo text-[clamp(1.6rem,6vw,2.1rem)] leading-tight text-balance text-ouro">{children}</h2>;

/** O olho do Oráculo, em ouro. */
const Olho = () => (
  <svg viewBox="0 0 240 160" className="h-44 w-auto" fill="none">
    <defs><radialGradient id="guia-iris" cx="42%" cy="36%" r="70%"><stop offset="0" stopColor="#dff8ff" /><stop offset=".35" stopColor="#58c9f2" /><stop offset="1" stopColor="#0c3f86" /></radialGradient></defs>
    <path d="M14 78Q120-18 226 78 120 166 14 78Z" fill="#0b1024" stroke="#d9b264" strokeWidth="7" strokeLinejoin="round" />
    <circle cx="120" cy="74" r="35" fill="url(#guia-iris)" stroke="#d9b264" strokeWidth="4" />
    <circle cx="120" cy="74" r="14" fill="#050914" /><circle cx="109" cy="62" r="6" fill="#fff" />
    <path d="M96 118q-6 26-24 30M130 121q14 26 44 22 16-4 13-17-4-10-14-5" stroke="#d9b264" strokeWidth="7" strokeLinecap="round" />
  </svg>
);

import Image from "next/image";
import Link from "next/link";
import { MoonPhase } from "astronomy-engine";
import type { CSSProperties, ReactNode } from "react";
import { CruzViva } from "@/components/igreja/CruzViva";
import { AnelDasPortas } from "@/components/landing/AnelDasPortas";
import { Astrolabio } from "@/components/landing/Astrolabio";
import { Cena } from "@/components/landing/Cena";
import { Conversa } from "@/components/landing/Conversa";
import { DUVIDA_CONVITE, DUVIDAS } from "@/components/landing/duvidas";
import { LuzDoCristal } from "@/components/landing/LuzDoCristal";
import { Surgir } from "@/components/landing/Surgir";
import { Testemunhas } from "@/components/landing/Testemunhas";
import { Topo } from "@/components/landing/Topo";
import { Logo } from "@/components/marca/Logo";
import { Portas } from "@/components/portal/Portas";
import { DesenhoLua } from "@/components/templo/DesenhoLua";
import { Aviso18 } from "@/components/ui/Aviso18";
import { listarObras } from "@/lib/biblioteca/carregar";
import { NOME_IGREJA } from "@/lib/igreja/culto";
import { listarDogmas } from "@/lib/igreja/dogmas";
import { portaAberta } from "@/lib/rito/porta";
import { romano } from "@/lib/ritual/romano";

const PASSOS: { titulo: string; texto: string; peca: ReactNode }[] = [
  { titulo: "Anúbis conduz", texto: "Você pergunta. Ele responde e devolve outra pergunta.", peca: <Image src="/arte/landing/cajado.webp" alt="" width={266} height={560} sizes="10rem" className="passo-cajado h-[19rem] w-auto" /> },
  { titulo: "Você atravessa", texto: "Sete portas, no seu ritmo. Em cada uma, o coração na balança.", peca: <Image src="/arte/landing/julgamento.webp" alt="" width={857} height={901} sizes="20rem" className="h-[17.5rem] w-auto max-w-none" /> },
  { titulo: "O Cristo acorda", texto: "O destino sempre esteve dentro de você.", peca: <CruzViva relevo className="h-[19.5rem] w-auto" /> },
];

/** Capas reais da Biblioteca que saltam do cartão. */
const CAPAS = ["ecos-da-gnose-01", "kybalion", "numeros-westcott", "textos-taoistas", "ecos-da-gnose-02"];

/** A página de entrada, para quem ainda não é da Escola. */
export function Landing() {
  const obras = listarObras();
  const capas = CAPAS.map((c) => obras.find((o) => o.obra === c)).filter((o) => o?.capa);
  return (
    <div className="landing relative z-10">
      <div aria-hidden className="landing-ceu"><i /><i /><i /></div>
      <LuzDoCristal />
      <Surgir />
      <Topo />
      <main>
        <Abertura />

        <Secao id="caminho" titulo="Um professor antigo para um caminho vivo">
          <ol className="mt-52 grid gap-y-48 md:grid-cols-3 md:gap-x-6">
            {PASSOS.map((p, i) => (
              <li key={p.titulo} data-surge="" style={{ "--ordem": i } as CSSProperties} className="cristal passo flex flex-col px-7 pt-40 pb-8 text-center">
                <div className="passo-peca" aria-hidden>{p.peca}</div>
                <h3 className="font-titulo text-[1.5rem]">{i + 1}. {p.titulo}</h3>
                <p className="mx-auto mt-2 max-w-[26ch] text-balance font-leitura text-[1.3rem] leading-snug text-pergaminho/95">{p.texto}</p>
              </li>
            ))}
          </ol>
        </Secao>

        <Secao titulo="Sete portas, do Chamado ao Retorno">
          <div className="mt-12"><AnelDasPortas /></div>
        </Secao>

        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:px-8 lg:grid-cols-2 lg:gap-16 lg:py-28">
          <div>
            <h2 data-surge="" className="font-titulo text-[clamp(1.75rem,4.6vw,2.9rem)] leading-[1.12] text-balance">O Apocalipse não é o fim. É o véu que cai.</h2>
            <p data-surge="" className="mt-6 max-w-[40ch] font-leitura text-[1.4rem] leading-snug text-pergaminho/95">A Escola não marca data e não vende medo. Ensina a atravessar com os pés no chão.</p>
          </div>
          <div data-surge=""><Conversa /></div>
        </section>

        <Secao id="escola" titulo="O que você encontra lá dentro">
          <div className="mt-12 grid gap-5 md:grid-cols-6">
            <Sala className="md:col-span-4" titulo="A Biblioteca" texto={`${obras.length} obras traduzidas, com o original ao lado.`}>
              <div className="sala-livros">
                {capas.map((o) => <Image key={o!.obra} src={o!.capa!} alt="" width={320} height={460} sizes="11rem" />)}
              </div>
            </Sala>
            <Sala className="md:col-span-2" titulo="O mapa astral" texto="O céu do minuto em que você nasceu."><Astrolabio className="h-56 w-auto" /></Sala>
            <Sala className="md:col-span-2" titulo="A Lua de agora" texto="A fase e o que ela pede."><DesenhoLua angulo={MoonPhase(new Date())} className="sala-lua h-48 w-48" /></Sala>
            <Sala className="md:col-span-4" titulo="A tribo" texto="Um fórum só para membros.">
              <div className="sala-falas font-titulo">{["Sonhos", "Relatos", "Dúvidas"].map((f) => <span key={f} className="cristal">{f}</span>)}</div>
            </Sala>
          </div>
        </Secao>

        <Testemunhas />

        <section id="igreja" className="mx-auto grid max-w-6xl scroll-mt-20 items-center gap-10 px-5 py-20 md:px-8 lg:grid-cols-[0.85fr_1fr] lg:gap-16 lg:py-28">
          <div data-surge=""><CruzViva relevo className="mx-auto h-auto w-full max-w-[17rem] lg:max-w-[26rem]" /></div>
          <div>
            <h2 data-surge="" className="font-titulo text-[clamp(1.75rem,4.6vw,2.9rem)] leading-[1.12] text-balance">Jesus Cristo está vivo. Em você, na folha e no cogumelo.</h2>
            <p data-surge="" className="mt-5 max-w-[40ch] font-leitura text-[1.4rem] leading-snug text-pergaminho/95">{NOME_IGREJA}: sete dogmas, e a sua fé continua sua.</p>
            <ol data-surge="" className="cristal mt-7 divide-y divide-bronze/20 px-5">
              {listarDogmas().map((d) => (
                <li key={d.slug}>
                  <details className="abre">
                    <summary className="flex items-center gap-4 py-3.5">
                      <span aria-hidden className="w-7 shrink-0 text-center font-titulo text-ouro">{romano(d.n)}</span>
                      <span className="flex-1 font-titulo text-[1.1rem] text-pergaminho">{d.titulo}</span>
                      <span aria-hidden className="abre-sinal text-2xl leading-none text-ouro">+</span>
                    </summary>
                    <p className="pb-4 pl-11 font-leitura text-[1.25rem] leading-snug text-pergaminho/95">{d.formula}</p>
                  </details>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="duvidas" className="mx-auto grid max-w-6xl scroll-mt-20 gap-8 px-5 py-20 md:px-8 lg:grid-cols-[1fr_1.7fr] lg:gap-16 lg:py-28">
          <h2 data-surge="" className="font-titulo text-[clamp(1.75rem,4.6vw,2.9rem)] leading-[1.12] text-balance">Antes de entrar</h2>
          <div data-surge="" className="cristal divide-y divide-bronze/20 px-6">
            {(portaAberta() ? DUVIDAS : [DUVIDA_CONVITE, ...DUVIDAS]).map((q) => (
              <details key={q.pergunta} className="abre">
                <summary className="flex items-center justify-between gap-6 py-5 text-[1.18rem] text-pergaminho">
                  <span>{q.pergunta}</span>
                  <span aria-hidden className="abre-sinal text-2xl leading-none text-ouro">+</span>
                </summary>
                <p className="max-w-[62ch] pb-5 font-leitura text-[1.25rem] leading-snug text-pergaminho/95">{q.resposta}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="px-5 pt-16 pb-24 text-center lg:pt-24 lg:pb-32">
          <h2 data-surge="" className="mx-auto max-w-[18ch] font-titulo text-[clamp(2rem,6vw,3.6rem)] leading-[1.1]">A porta está dentro. Anúbis segura a luz.</h2>
          <div data-surge="" className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center"><Portas /></div>
          <div className="mt-10"><Aviso18 porConvite={!portaAberta()} /></div>
        </section>
      </main>

      <footer>
        <div className="mx-auto flex max-w-6xl flex-col gap-6 border-t border-bronze/25 px-5 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] text-[1rem] text-cinza md:flex-row md:items-center md:justify-between md:px-8">
          <span className="flex items-center gap-3"><Logo pequena className="h-9 w-auto" />Escola de Anúbis, 2026</span>
          <nav aria-label="Rodapé" className="flex flex-wrap gap-x-6 gap-y-2">
            <a href="#igreja" className="hover:text-ouro">A Igreja</a>
            <a href="#duvidas" className="hover:text-ouro">Dúvidas</a>
            <Link href="/rito/entrar" className="hover:text-ouro">Entrar</Link>
            <Link href="/rito/recuperar" className="hover:text-ouro">Recuperar acesso</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

/** A primeira tela: Anúbis de frente, o sol das sete portas atrás e a promessa numa laje de cristal à frente dele. */
function Abertura() {
  return (
    <section className="abertura relative flex flex-col justify-end px-4 md:px-8">
      <Cena />
      <div data-lente="" data-surge="" className="cristal abertura-laje relative mx-auto w-full max-w-[62rem] px-5 py-7 text-center md:px-10 md:py-9">
        <h1 className="font-titulo text-[clamp(2.05rem,5.1vw,3.6rem)] leading-[1.06] text-balance">Encontre o seu mestre interior</h1>
        <p className="mt-3 font-leitura text-[clamp(1.3rem,4.4vw,1.6rem)] leading-snug text-balance text-pergaminho">Uma escola digital onde Anúbis é o professor.</p>
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center"><Portas /></div>
      </div>
    </section>
  );
}

function Secao({ id, titulo, children }: { id?: string; titulo: string; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20 md:px-8 lg:py-28">
      <h2 data-surge="" className="max-w-[22ch] font-titulo text-[clamp(1.75rem,4.6vw,2.9rem)] leading-[1.12] text-balance">{titulo}</h2>
      {children}
    </section>
  );
}

/** Um cartão de cristal: a peça em relevo em cima, o nome e uma frase embaixo. */
function Sala({ titulo, texto, className = "", children }: { titulo: string; texto: string; className?: string; children: ReactNode }) {
  return (
    <article data-surge="" className={`cristal flex flex-col ${className}`}>
      <div aria-hidden className="sala-palco">{children}</div>
      <div className="px-7 pb-7">
        <h3 className="font-titulo text-[1.4rem]">{titulo}</h3>
        <p className="mt-1 font-leitura text-[1.25rem] leading-snug text-pergaminho/95">{texto}</p>
      </div>
    </article>
  );
}

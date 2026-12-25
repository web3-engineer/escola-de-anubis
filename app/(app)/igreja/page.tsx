import Link from "next/link";
import { CruzViva } from "@/components/igreja/CruzViva";
import { Oficios } from "@/components/igreja/Oficios";
import { IconeSeta } from "@/components/nav/icones";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { CREDO, NOME_IGREJA, NUNCA_PEDE, PEDE } from "@/lib/igreja/culto";
import { proximosDiasSantos } from "@/lib/igreja/diasSantos";
import { dogmaDoDia, listarDogmas } from "@/lib/igreja/dogmas";
import { romano } from "@/lib/ritual/romano";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Igreja" };

const dataCurta = (iso: string) => new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
const falta = (n: number) => (n === 0 ? "hoje" : n === 1 ? "amanhã" : `em ${n} dias`);

export default async function Igreja() {
  await exigirMembro();
  const agora = new Date();
  const hoje = dogmaDoDia(agora);

  return (
    <div className="tela-larga space-y-14">
      <TopoPagina titulo="Igreja" subtitulo={NOME_IGREJA}>
        <CruzViva nasce className="mx-auto mt-4 h-auto w-full max-w-[17rem] md:max-w-[19rem]" />
        <p className="mx-auto mt-4 max-w-[34ch] font-leitura text-[1.5rem] leading-snug text-balance text-pergaminho">
          Jesus Cristo está vivo, e mora em você.
        </p>
      </TopoPagina>

      <Link href={`/igreja/dogmas/${hoje.slug}`} className="vidro group block p-6 text-center transition-colors hover:border-ouro/50!">
        <span className="block font-titulo text-[0.95rem] text-brasa">Para hoje</span>
        <span className="mt-2 block font-leitura text-[1.35rem] leading-snug text-balance text-pergaminho italic">{hoje.formula}</span>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm text-ouro">Meditar no dogma {romano(hoje.n)}<IconeSeta /></span>
      </Link>

      <section aria-labelledby="dogmas">
        <h2 id="dogmas" className="scroll-mt-28 font-titulo text-[1.4rem] text-ouro">Os sete dogmas</h2>
        <p className="mt-1 font-leitura text-lg text-pergaminho/90">O que esta Igreja crê, sem rodeio.</p>
        <ol className="mt-4 divide-y divide-bronze/25 border-y border-bronze/25 lg:grid lg:grid-cols-2 lg:gap-x-10 lg:divide-y-0 lg:border-b-0 lg:[&>li]:border-b lg:[&>li]:border-bronze/25">
          {listarDogmas().map((d) => (
            <li key={d.slug}>
              <Link href={`/igreja/dogmas/${d.slug}`} className="group flex items-center gap-4 py-4">
                <span aria-hidden className="w-9 shrink-0 text-center font-titulo text-[1.15rem] text-bronze group-hover:text-ouro">{romano(d.n)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-titulo text-[1.08rem] text-pergaminho group-hover:text-ouro">{d.titulo}</span>
                  <span className="mt-0.5 block font-leitura text-[1.08rem] leading-snug text-pergaminho/80">{d.formula}</span>
                </span>
                <span className="shrink-0 text-ouro transition-transform group-hover:translate-x-0.5"><IconeSeta /></span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="credo" className="text-center">
        <h2 id="credo" className="font-titulo text-[1.4rem] text-ouro">O Credo</h2>
        <div className="mx-auto mt-4 max-w-[36ch] space-y-3 font-leitura text-[1.25rem] leading-snug text-balance text-pergaminho">
          {CREDO.map((c) => <p key={c}>{c}</p>)}
          <p className="text-ouro">Amém.</p>
        </div>
      </section>

      <section aria-labelledby="oficios">
        <h2 id="oficios" className="font-titulo text-[1.4rem] text-ouro">Os ofícios</h2>
        <p className="mt-1 font-leitura text-lg text-pergaminho/90">Três ritos para celebrar onde você estiver, só ou com os seus. Não é preciso sacerdote nem templo.</p>
        <Oficios />
      </section>

      <section aria-labelledby="dias">
        <h2 id="dias" className="font-titulo text-[1.4rem] text-ouro">Dias santos</h2>
        <ul className="mt-4 divide-y divide-bronze/25 border-y border-bronze/25">
          {proximosDiasSantos(agora).map((d) => (
            <li key={d.slug} className="grid gap-x-6 py-4 sm:grid-cols-[11rem_1fr]">
              <p className="text-[0.95rem] text-cinza">
                <time dateTime={d.iso} className="block text-pergaminho first-letter:uppercase">{dataCurta(d.iso)}</time>
                {falta(d.faltam)}
              </p>
              <div className="mt-1 sm:mt-0">
                <h3 className="font-titulo text-[1.05rem] text-pergaminho">{d.nome}</h3>
                <p className="font-leitura text-[1.08rem] leading-snug text-pergaminho/85">{d.texto}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="O que a Igreja pede e o que nunca pede" className="grid gap-8 sm:grid-cols-2">
        <Lista titulo="A Igreja pede" itens={PEDE} sinal="☥" />
        <Lista titulo="A Igreja nunca pede" itens={NUNCA_PEDE} sinal="×" />
      </section>

      <footer className="border-t border-bronze/25 pt-6 text-[0.95rem] leading-relaxed text-cinza">
        <p>A {NOME_IGREJA} nasceu na Escola de Anúbis, no Brasil, em 2026. A liberdade de crença e de culto é garantida pela Constituição, no artigo 5º, inciso VI.</p>
        <p className="mt-2">A Escola não pergunta nem registra a sua religião. Todo membro pode ler e celebrar, seja qual for a sua fé.</p>
      </footer>
    </div>
  );
}

function Lista({ titulo, itens, sinal }: { titulo: string; itens: string[]; sinal: string }) {
  return (
    <div>
      <h2 className="font-titulo text-[1.2rem] text-ouro">{titulo}</h2>
      <ul className="mt-3 space-y-2.5 font-leitura text-[1.12rem] leading-snug text-pergaminho/95">
        {itens.map((i) => (
          <li key={i} className="flex gap-3">
            <span aria-hidden className="w-4 shrink-0 text-center text-ouro">{sinal}</span>
            <span>{i}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

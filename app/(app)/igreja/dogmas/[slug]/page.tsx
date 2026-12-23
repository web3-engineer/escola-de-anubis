import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/biblioteca/Markdown";
import { BotaoLink } from "@/components/ui/Botao";
import { lerDogma, listarDogmas } from "@/lib/igreja/dogmas";
import { romano } from "@/lib/ritual/romano";
import { exigirMembro } from "@/lib/sessao";

export async function generateMetadata({ params }: PageProps<"/igreja/dogmas/[slug]">): Promise<Metadata> {
  return { title: lerDogma((await params).slug)?.titulo ?? "Igreja" };
}

export default async function PaginaDogma({ params }: PageProps<"/igreja/dogmas/[slug]">) {
  await exigirMembro();
  const d = lerDogma((await params).slug);
  if (!d) notFound();
  const todos = listarDogmas();
  const anterior = todos[d.n - 2];
  const seguinte = todos[d.n];

  return (
    <article className="space-y-10">
      <header className="text-center">
        <Link href="/igreja" className="text-sm text-ouro underline-offset-4 hover:underline">← Igreja</Link>
        <p aria-hidden className="mt-6 font-titulo text-[2.6rem] leading-none text-bronze">{romano(d.n)}</p>
        <h1 className="mt-2 font-titulo text-[clamp(1.5rem,6.5vw,2.3rem)] leading-tight">{d.titulo}</h1>
        <p className="mx-auto mt-5 max-w-[30ch] font-leitura text-[clamp(1.45rem,5.6vw,1.9rem)] leading-snug text-balance text-pergaminho">{d.formula}</p>
      </header>

      {d.slug === "os-mestres" && (
        <Image src="/arte/anubis-guardiao.webp" alt="Anúbis, o mestre das travessias" width={1122} height={1402} sizes="(min-width: 768px) 24rem, 80vw" className="arte-topo mx-auto h-auto w-4/5 max-w-sm" />
      )}

      <Markdown>{d.corpo}</Markdown>

      <section aria-labelledby="antigos">
        <h2 id="antigos" className="font-titulo text-[1.25rem] text-ouro">O que os antigos ensinaram</h2>
        <ul className="mt-3 divide-y divide-bronze/25 border-y border-bronze/25">
          {d.antigos.map((a) => (
            <li key={a.ensino} className="py-4">
              <p className="font-leitura text-[1.22rem] leading-snug text-pergaminho">{a.ensino}</p>
              <p className="mt-1.5 text-[0.95rem] text-cinza">{a.ref}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[0.95rem] text-cinza">Ensinos ditos com as nossas palavras, a partir de traduções publicadas.</p>
      </section>

      <section aria-labelledby="viver">
        <h2 id="viver" className="font-titulo text-[1.25rem] text-ouro">Como se vive</h2>
        <div className="mt-3"><Markdown>{d.viver.map((v) => `- ${v}`).join("\n")}</Markdown></div>
      </section>

      <section aria-labelledby="leituras">
        <h2 id="leituras" className="font-titulo text-[1.25rem] text-ouro">Para ler na Bíblia</h2>
        <ul className="mt-3 divide-y divide-bronze/25 border-y border-bronze/25">
          {d.leituras.map((l) => (
            <li key={l.ref} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3">
              <span className="font-leitura text-[1.12rem] text-pergaminho/95">{l.assunto}</span>
              <span className="text-[0.98rem] whitespace-nowrap text-ouro">{l.ref}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="oracao" className="vidro px-6 py-8 text-center">
        <h2 id="oracao" className="font-titulo text-[1.1rem] text-ouro">Oração</h2>
        <p className="mx-auto mt-3 max-w-[34ch] font-leitura text-[1.4rem] leading-snug text-balance text-pergaminho italic">{d.oracao}</p>
      </section>

      <div className="text-center"><BotaoLink href="/oraculo/perguntar">Perguntar a Anúbis</BotaoLink></div>

      <nav aria-label="Outros dogmas" className="flex justify-between gap-6 border-t border-bronze/25 pt-5 text-[0.98rem]">
        {anterior ? <Link href={`/igreja/dogmas/${anterior.slug}`} className="text-pergaminho hover:text-ouro">← {anterior.titulo}</Link> : <span />}
        {seguinte ? <Link href={`/igreja/dogmas/${seguinte.slug}`} className="text-right text-pergaminho hover:text-ouro">{seguinte.titulo} →</Link> : <Link href="/igreja" className="text-right text-pergaminho hover:text-ouro">Voltar à Igreja</Link>}
      </nav>
    </article>
  );
}

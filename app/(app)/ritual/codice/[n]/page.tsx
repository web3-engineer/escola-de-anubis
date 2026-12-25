import Link from "next/link";
import { notFound } from "next/navigation";
import { DateTime } from "luxon";
import ReactMarkdown from "react-markdown";
import { NotasSobreIsto } from "@/components/caderno/NotasSobreIsto";
import { AstroGlifo } from "@/components/mesa/AstroGlifo";
import { Carta } from "@/components/mesa/Carta";
import { Painel } from "@/components/ui/Painel";
import { notasDeCartas } from "@/lib/caderno/consultas";
import { lerCarta } from "@/lib/conteudo/tarot";
import { cartasTiradas } from "@/lib/ritual/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Carta do códice" };

/** Leitura completa de uma carta, só para quem já a tirou (as outras dão 404 e não vazam o texto). */
export default async function CartaDoCodice({ params }: { params: Promise<{ n: string }> }) {
  const { n: bruto } = await params;
  const s = await exigirMembro();
  const n = /^\d{1,2}$/.test(bruto) ? Number(bruto) : -1;
  const carta = lerCarta(n);
  if (!carta) notFound();
  const [tiradas, notas] = await Promise.all([cartasTiradas(s.supabase), notasDeCartas(s.supabase, s.user.id, n)]);
  const datas = tiradas.get(n);
  if (!datas?.length) notFound();

  const quando = datas.map((d) => DateTime.fromISO(d).setLocale("pt-BR").toFormat("d 'de' LLLL 'de' yyyy"));
  return (
    <article className="space-y-8">
      <p className="text-sm">
        <Link href="/ritual/codice" className="text-cinza hover:text-pergaminho">← Códice</Link>
      </p>
      <Carta carta={carta} invertida={false} revelada />
      <header className="text-center">
        <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">{carta.titulo}</h1>
        <p className="mt-1 font-leitura text-xl text-pergaminho italic">{carta.resumo}</p>
        <p className="regencia mx-auto mt-4"><AstroGlifo astro={carta.astro} />{carta.regencia}</p>
      </header>

      <Painel className="space-y-4">
        <div>
          <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">EM PÉ</p>
          <p className="mt-1 font-leitura text-lg text-pergaminho/95">{carta.luz}</p>
        </div>
        <div>
          <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">INVERTIDA</p>
          <p className="mt-1 font-leitura text-lg text-pergaminho/95">{carta.sombra}</p>
        </div>
        <p className="border-l-2 border-ouro/60 pl-4 font-leitura text-lg text-pergaminho/95">
          <span className="font-titulo text-sm tracking-[0.15em] text-ouro">PRÁTICA · </span>
          {carta.pratica}
        </p>
      </Painel>

      <div className="leitura space-y-4 font-leitura text-[1.18rem] leading-relaxed text-pergaminho/95">
        <ReactMarkdown>{carta.corpo}</ReactMarkdown>
      </div>

      <p className="text-sm text-cinza">Saiu para você em: {quando.join(" · ")}.</p>
      <NotasSobreIsto paginas={notas} />
    </article>
  );
}

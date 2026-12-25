import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { EtapaItem } from "@/components/estudos/EtapaItem";
import { PlayerYoutube } from "@/components/estudos/PlayerYoutube";
import { Painel } from "@/components/ui/Painel";
import { acervo, estudosDaPessoa } from "@/lib/estudos/consultas";
import { etapasDe, mostrarEtapa } from "@/lib/estudos/etapas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Estudo" };

export default async function Estudo({ params }: PageProps<"/caminho/estudo/[id]">) {
  const s = await exigirMembro();
  const { id } = await params;
  const achado = (await estudosDaPessoa(s.supabase)).find((e) => e.estudo.id === id);
  if (!achado) notFound();
  const { estudo, feitas, total, proxima } = achado;
  const livros = await acervo(s.supabase);
  return (
    <div className="space-y-7">
      <header>
        <Link href="/caminho" className="text-sm text-cinza hover:text-pergaminho">Voltar ao Caminho</Link>
        <h1 className="mt-3 font-titulo text-[1.8rem] leading-tight wrap-anywhere text-ouro">{estudo.titulo}</h1>
        {estudo.descricao && <p className="mt-2 font-leitura text-xl text-pergaminho/95 italic">{estudo.descricao}</p>}
      </header>
      <Painel>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-titulo text-[1.15rem] text-ouro">O que fazer</h2>
          <p className="text-sm text-cinza">{feitas.length} de {total}</p>
        </div>
        <ul className="mt-1 divide-y divide-bronze/15">
          {etapasDe(estudo).map((e) => <EtapaItem key={e.id} estudo={estudo.id} etapa={e.id} {...mostrarEtapa(e, livros)} feita={feitas.includes(e.id)} />)}
        </ul>
        {!proxima && <p role="status" className="surgir mt-3 border-t border-bronze/20 pt-4 font-leitura text-lg text-ouro italic">Estudo cumprido. O que você aprendeu agora caminha com você.</p>}
      </Painel>
      {estudo.youtube_id && <PlayerYoutube id={estudo.youtube_id} titulo={estudo.titulo} />}
      {estudo.conteudo && <div className="prosa font-leitura text-lg wrap-anywhere text-pergaminho/95"><ReactMarkdown>{estudo.conteudo}</ReactMarkdown></div>}
    </div>
  );
}

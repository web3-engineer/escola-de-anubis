import Link from "next/link";
import type { Modulo } from "@/lib/estudos/consultas";
import type { Video } from "@/lib/estudos/youtube";
import { PlayerYoutube } from "./PlayerYoutube";
import { VideosCanal } from "./VideosCanal";

const nomes = { curso: "Curso", leitura: "Leitura", video: "Vídeo", transmissao: "Transmissão" } as const;
export function EstudosForum({ modulos, videos, videoSelecionado, publica = false }: { /** Quem publica no feed. */ publica?: boolean; modulos: Modulo[]; videos: Video[]; videoSelecionado?: string }) {
  const transmissoes = modulos.filter((m) => m.tipo === "transmissao");
  const estudos = modulos.filter((m) => m.tipo !== "transmissao");
  return <div className="mb-12 space-y-9">
    <VideosCanal videos={videos} videoSelecionado={videoSelecionado} jaAberta />
    {transmissoes.length > 0 && <section className="space-y-3"><h2 className="font-titulo text-2xl text-ouro">Transmissões</h2>{transmissoes.map((m) => <details key={m.id} className="vidro p-4"><summary className="cursor-pointer font-titulo text-ouro">{m.titulo}</summary><p className="my-3 text-cinza">{m.descricao}</p>{m.youtube_id && <PlayerYoutube id={m.youtube_id} titulo={m.titulo} />}</details>)}</section>}
    {estudos.length > 0 && <section id="cursos" className="scroll-mt-28 space-y-3 md:scroll-mt-20"><h2 className="font-titulo text-2xl text-ouro">Cursos e leituras</h2>
      {estudos.map((m) => <Link key={m.id} href={`/caminho/estudo/${m.id}`} className="vidro block p-5 transition-colors hover:border-ouro/50!"><span className="font-titulo text-lg text-ouro"><span className="mr-2 text-xs text-bronze">{nomes[m.tipo]}</span>{m.titulo}</span>{m.descricao && <span className="mt-1 block font-leitura text-lg text-pergaminho/80">{m.descricao}</span>}</Link>)}
    </section>}
    {publica && <div className="border-t border-bronze/25 pt-2"><Link href="/forum/novo" className="text-sm text-ouro hover:underline">Compartilhar uma reflexão</Link></div>}
  </div>;
}

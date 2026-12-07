import Link from "next/link";
import ReactMarkdown from "react-markdown";
import type { Modulo } from "@/lib/estudos/consultas";
import type { Video } from "@/lib/estudos/youtube";
import { PlayerYoutube } from "./PlayerYoutube";
import { VideosCanal } from "./VideosCanal";

const nomes = { curso: "Curso", leitura: "Leitura", video: "Vídeo", transmissao: "Transmissão" } as const;
export function EstudosForum({ modulos, videos, videoSelecionado }: { modulos: Modulo[]; videos: Video[]; videoSelecionado?: string }) {
  const transmissoes = modulos.filter((m) => m.tipo === "transmissao");
  const estudos = modulos.filter((m) => m.tipo !== "transmissao");
  return <div className="mb-12 space-y-9">
    <VideosCanal videos={videos} videoSelecionado={videoSelecionado} />
    {transmissoes.length > 0 && <section className="space-y-3"><h2 className="font-titulo text-2xl text-ouro">Transmissões</h2>{transmissoes.map((m) => <details key={m.id} className="vidro p-4"><summary className="cursor-pointer font-titulo text-ouro">{m.titulo}</summary><p className="my-3 text-cinza">{m.descricao}</p>{m.youtube_id && <PlayerYoutube id={m.youtube_id} titulo={m.titulo} />}</details>)}</section>}
    <section id="cursos" className="scroll-mt-28 space-y-3 md:scroll-mt-20"><div><p className="text-xs tracking-[0.16em] text-bronze">APRENDER NA ESCOLA</p><h2 className="mt-1 font-titulo text-2xl text-ouro">Cursos e leituras</h2></div>
      {estudos.length === 0 ? <p className="font-leitura text-lg text-cinza">Os primeiros conteúdos estão sendo preparados.</p> : estudos.map((m) => <details key={m.id} className="vidro p-5"><summary className="cursor-pointer font-titulo text-lg text-ouro"><span className="mr-2 text-xs text-bronze">{nomes[m.tipo]}</span>{m.titulo}</summary>{m.descricao && <p className="mt-3 font-leitura text-lg text-pergaminho/80">{m.descricao}</p>}{m.youtube_id && <div className="mt-4"><PlayerYoutube id={m.youtube_id} titulo={m.titulo} /></div>}{m.conteudo && <div className="prose-ritual mt-4 space-y-3 break-words font-leitura text-lg text-pergaminho/95"><ReactMarkdown>{m.conteudo}</ReactMarkdown></div>}</details>)}
    </section>
    <div className="border-t border-bronze/25 pt-2"><Link href="/forum/novo" className="text-sm text-ouro hover:underline">Compartilhar uma reflexão</Link></div>
  </div>;
}

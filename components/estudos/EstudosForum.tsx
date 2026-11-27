import Link from "next/link";
import ReactMarkdown from "react-markdown";
import type { Modulo } from "@/lib/estudos/consultas";
import { CANAL_URL, type Video } from "@/lib/estudos/youtube";
import { PlayerYoutube } from "./PlayerYoutube";

const nomes = { curso: "Curso", leitura: "Leitura", video: "Vídeo", transmissao: "Transmissão" } as const;
export function EstudosForum({ modulos, videos, videoSelecionado }: { modulos: Modulo[]; videos: Video[]; videoSelecionado?: string }) {
  const transmissoes = modulos.filter((m) => m.tipo === "transmissao");
  const estudos = modulos.filter((m) => m.tipo !== "transmissao");
  return <div className="mb-12 space-y-9">
    <section id="videos" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs tracking-[0.16em] text-bronze">CANAL DA ESCOLA</p><h2 className="mt-1 font-titulo text-2xl text-ouro">Vídeos e reflexões</h2></div><a href={CANAL_URL} target="_blank" rel="noreferrer" className="text-sm text-ouro underline-offset-4 hover:underline">Visitar o canal ↗</a></div>
      {videos.length === 0 ? <p className="font-leitura text-lg text-cinza">Os vídeos não estão disponíveis agora. Você pode visitar o canal diretamente.</p> : <div className="grid gap-3 sm:grid-cols-2">{videos.map((v) => <details key={v.id} open={videoSelecionado === v.id} className="vidro overflow-hidden">
        <summary className="cursor-pointer p-4 font-titulo text-ouro marker:text-bronze">{v.titulo}</summary>
        <div className="space-y-2 px-3 pb-3"><PlayerYoutube id={v.id} titulo={v.titulo} /><p className="text-xs text-cinza">Publicado em {new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "long" }).format(new Date(v.publicado))}</p></div>
      </details>)}</div>}
    </section>
    {transmissoes.length > 0 && <section className="space-y-3"><h2 className="font-titulo text-2xl text-ouro">Transmissões</h2>{transmissoes.map((m) => <details key={m.id} className="vidro p-4"><summary className="cursor-pointer font-titulo text-ouro">{m.titulo}</summary><p className="my-3 text-cinza">{m.descricao}</p>{m.youtube_id && <PlayerYoutube id={m.youtube_id} titulo={m.titulo} />}</details>)}</section>}
    <section className="space-y-3"><div><p className="text-xs tracking-[0.16em] text-bronze">APRENDER NA ESCOLA</p><h2 className="mt-1 font-titulo text-2xl text-ouro">Cursos e leituras</h2></div>
      {estudos.length === 0 ? <p className="font-leitura text-lg text-cinza">Os primeiros conteúdos estão sendo preparados.</p> : estudos.map((m) => <details key={m.id} className="vidro p-5"><summary className="cursor-pointer font-titulo text-lg text-ouro"><span className="mr-2 text-xs text-bronze">{nomes[m.tipo]}</span>{m.titulo}</summary>{m.descricao && <p className="mt-3 font-leitura text-lg text-pergaminho/80">{m.descricao}</p>}{m.youtube_id && <div className="mt-4"><PlayerYoutube id={m.youtube_id} titulo={m.titulo} /></div>}{m.conteudo && <div className="prose-ritual mt-4 space-y-3 break-words font-leitura text-lg text-pergaminho/95"><ReactMarkdown>{m.conteudo}</ReactMarkdown></div>}</details>)}
    </section>
    <div className="border-t border-bronze/25 pt-2"><Link href="/forum/novo" className="text-sm text-ouro hover:underline">Compartilhar uma reflexão</Link></div>
  </div>;
}

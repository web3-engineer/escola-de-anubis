import Link from "next/link";
import { notFound } from "next/navigation";
import { AcoesMembro } from "@/components/forum/AcoesMembro";
import { Avatar } from "@/components/forum/Avatar";
import { AvatarAoVivo, OuvirLives } from "@/components/live/AoVivo";
import { Denunciar } from "@/components/forum/Denunciar";
import { Grade } from "@/components/forum/Grade";
import { NOME_SIGNO } from "@/lib/astro/nomes";
import type { Signo } from "@/lib/astro/tipos";
import { capitulo } from "@/lib/desperto/capitulos";
import { carregarFeed } from "@/lib/forum/consultas";
import { comAvatar } from "@/lib/forum/fotos";
import { mostrarInteresses } from "@/lib/forum/interesses";
import { liveLigada } from "@/lib/live/servidor";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Perfil" };

type Publico = { id: string; nome_exibicao: string; avatar_url: string | null; bio: string | null; interesses: string[]; sol: Signo | null; lua: Signo | null; asc_signo: Signo | null; capitulo: number | null; publicacoes: number; seguidores: number; seguindo: number };

const BOTAO = "flex h-11 flex-1 items-center justify-center rounded-lg px-4 font-titulo text-[0.95rem]";

export default async function Membro({ params }: PageProps<"/membro/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const s = await exigirMembro();
  const { data } = await s.supabase.rpc("perfil_publico", { uid: id });
  const [p] = await comAvatar(s.supabase, (data as Publico[] | null) ?? []);
  if (!p) notFound();
  const eu = id === s.user.id;
  const [{ data: sigo }, { data: bloqueei }, posts, { data: live }] = await Promise.all([
    s.supabase.from("follows").select("seguido").eq("seguidor", s.user.id).eq("seguido", id).maybeSingle(),
    s.supabase.from("blocks").select("bloqueado").eq("bloqueador", s.user.id).eq("bloqueado", id).maybeSingle(),
    carregarFeed(s, { espaco: "forum", autor: id }),
    liveLigada() ? s.supabase.from("lives").select("id, titulo").eq("dono", id).eq("estado", "ao_vivo").maybeSingle<{ id: string; titulo: string }>() : { data: null },
  ]);
  const ceu = [p.sol && `Sol em ${NOME_SIGNO[p.sol]}`, p.lua && `Lua em ${NOME_SIGNO[p.lua]}`, p.asc_signo && `Ascendente em ${NOME_SIGNO[p.asc_signo]}`].filter(Boolean);
  const interesses = mostrarInteresses(p.interesses, eu ? [] : (s.perfil.interesses ?? []));
  const numeros: [number, string][] = [[p.publicacoes, p.publicacoes === 1 ? "publicação" : "publicações"], [p.seguidores, p.seguidores === 1 ? "seguidor" : "seguidores"], [p.seguindo, "seguindo"]];
  return (
    <div>
      <header className="mb-6">
        <div className="flex items-center gap-4 min-[400px]:gap-6">
          {live ? <Link href={`/live/${live.id}`} aria-label={eu ? "Voltar para a sua live" : `Assistir à live de ${p.nome_exibicao}`}><AvatarAoVivo nome={p.nome_exibicao} url={p.avatar_url} tamanho={84} /></Link> : <Avatar nome={p.nome_exibicao} url={p.avatar_url} tamanho={84} anel />}
          {liveLigada() && <OuvirLives noAr={live ? [live.id] : []} dono={id} />}
          <ul className="grid min-w-0 flex-1 grid-cols-3 text-center">
            {numeros.map(([n, rotulo]) => (
              <li key={rotulo} className="min-w-0">
                <span className="block font-titulo text-xl leading-tight text-pergaminho">{n.toLocaleString("pt-BR")}</span>
                <span className="block text-[0.7rem] text-cinza min-[380px]:text-[0.8rem]">{rotulo}</span>
              </li>
            ))}
          </ul>
        </div>
        <h1 className="mt-4 font-titulo text-[1.45rem] leading-tight wrap-anywhere text-ouro">{p.nome_exibicao}</h1>
        {p.bio && <p className="mt-1.5 font-leitura text-[1.2rem] leading-snug whitespace-pre-line wrap-anywhere text-pergaminho/95">{p.bio}</p>}
        {eu && !p.bio && <p className="mt-1.5 font-leitura text-lg text-cinza italic">Conte à tribo quem você é e o que ama estudar.</p>}
        {(ceu.length > 0 || p.capitulo) && <p className="mt-1.5 text-sm text-cinza">{[...ceu, p.capitulo && capitulo(p.capitulo).nome].filter(Boolean).join(", ")}</p>}
        {interesses.length > 0 && (
          <ul aria-label="Interesses" className="mt-3 flex flex-wrap gap-2">
            {interesses.map((i) => <li key={i.id} className="ficha ficha-parada" data-ativa={i.comum}>{i.nome}{i.comum && <span className="sr-only"> (você também)</span>}</li>)}
          </ul>
        )}
        {live && <Link href={`/live/${live.id}`} className="mt-4 flex min-h-12 items-center justify-center rounded-lg bg-[#c2382a] px-4 py-2 text-center font-titulo text-[0.95rem] text-balance text-white hover:brightness-110">{eu ? "Voltar para a sua live" : live.titulo ? `Assistir ao vivo: ${live.titulo}` : "Assistir ao vivo"}</Link>}
        <div className="mt-4">
          {eu ? (
            <div className="flex gap-2.5">
              <Link href="/perfil/editar" className={`${BOTAO} border border-bronze/50 text-pergaminho hover:border-ouro`}>Editar perfil</Link>
              <Link href="/forum/novo" className={`${BOTAO} bg-ouro text-noite hover:brightness-110`}>Publicar</Link>
            </div>
          ) : (
            <AcoesMembro alvo={id} sigo={!!sigo} bloqueei={!!bloqueei}><Denunciar alvoTipo="membro" alvoId={id} /></AcoesMembro>
          )}
        </div>
      </header>
      <h2 className="sr-only">Publicações</h2>
      <Grade posts={posts} autor={id} vazio={eu ? "Seu mural está esperando a primeira foto." : bloqueei ? "Você bloqueou esta pessoa." : "Nada publicado ainda."} />
    </div>
  );
}

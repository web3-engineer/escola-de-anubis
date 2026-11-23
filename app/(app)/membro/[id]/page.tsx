import { notFound } from "next/navigation";
import { AcoesMembro } from "@/components/forum/AcoesMembro";
import { Denunciar } from "@/components/forum/Denunciar";
import { Feed } from "@/components/forum/Feed";
import { Avatar } from "@/components/forum/Post";
import { NOME_SIGNO } from "@/lib/astro/nomes";
import type { Signo } from "@/lib/astro/tipos";
import { capitulo } from "@/lib/desperto/capitulos";
import { carregarFeed } from "@/lib/forum/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Membro" };

type Publico = { id: string; nome_exibicao: string; avatar_url: string | null; sol: Signo | null; lua: Signo | null; asc_signo: Signo | null; capitulo: number | null };

export default async function Membro({ params }: PageProps<"/membro/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const s = await exigirMembro();
  const { data } = await s.supabase.rpc("perfil_publico", { uid: id });
  const p = (data as Publico[] | null)?.[0];
  if (!p) notFound();
  const eu = id === s.user.id;
  const [{ data: sigo }, { data: bloqueei }, posts] = await Promise.all([
    s.supabase.from("follows").select("seguido").eq("seguidor", s.user.id).eq("seguido", id).maybeSingle(),
    s.supabase.from("blocks").select("bloqueado").eq("bloqueador", s.user.id).eq("bloqueado", id).maybeSingle(),
    carregarFeed(s, { espaco: "forum", autor: id, limite: 20 }),
  ]);
  const ceu = [p.sol && `Sol em ${NOME_SIGNO[p.sol]}`, p.lua && `Lua em ${NOME_SIGNO[p.lua]}`, p.asc_signo && `Ascendente em ${NOME_SIGNO[p.asc_signo]}`].filter(Boolean);
  return (
    <div>
      <header className="mb-8 flex flex-wrap items-center gap-5">
        <Avatar nome={p.nome_exibicao} url={p.avatar_url} tamanho={72} />
        <div className="min-w-0 flex-1">
          <h1 className="font-titulo text-[1.8rem] tracking-[0.03em] wrap-anywhere text-ouro">{p.nome_exibicao}</h1>
          {ceu.length > 0 && <p className="font-leitura text-lg text-pergaminho/95 italic">{ceu.join(" · ")}</p>}
          {p.capitulo && <p className="text-sm text-cinza">Capítulo {p.capitulo}, {capitulo(p.capitulo).nome}</p>}
        </div>
        {!eu && <AcoesMembro alvo={id} sigo={!!sigo} bloqueei={!!bloqueei} />}
      </header>
      {!eu && <div className="-mt-5 mb-6"><Denunciar alvoTipo="membro" alvoId={id} /></div>}
      <h2 className="mb-4 font-titulo text-[1.1rem] tracking-[0.05em] text-ouro">Relatos</h2>
      <Feed posts={posts} espaco="forum" vazio="Nenhum relato ainda." />
    </div>
  );
}

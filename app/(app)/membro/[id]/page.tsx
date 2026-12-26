import Link from "next/link";
import { notFound } from "next/navigation";
import { AcoesMembro } from "@/components/forum/AcoesMembro";
import { Avatar } from "@/components/forum/Avatar";
import { OuvirLives } from "@/components/live/AoVivo";
import { Denunciar } from "@/components/forum/Denunciar";
import { Grade } from "@/components/forum/Grade";
import { LinksPerfil } from "@/components/perfil/LinksPerfil";
import { MeuPercurso } from "@/components/perfil/MeuPercurso";
import { Louro, Moldura, OlhoRaiado } from "@/components/perfil/Moldura";
import { NOME_SIGNO } from "@/lib/astro/nomes";
import type { Signo } from "@/lib/astro/tipos";
import { capitulo } from "@/lib/desperto/capitulos";
import { podePublicar } from "@/lib/forum/casa";
import { carregarFeed } from "@/lib/forum/consultas";
import { comAvatar } from "@/lib/forum/fotos";
import { mostrarInteresses } from "@/lib/forum/interesses";
import { liveLigada } from "@/lib/live/servidor";
import type { LinkPerfil } from "@/lib/forum/links";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Perfil" };

type Publico = { id: string; nome_exibicao: string; avatar_url: string | null; bio: string | null; interesses: string[]; links: LinkPerfil[]; sol: Signo | null; lua: Signo | null; asc_signo: Signo | null; capitulo: number | null; publicacoes: number; seguidores: number; seguindo: number; /** Quem fala no feed da Escola: ADMs e vozes da casa. O ADM interno não entra. */ casa: boolean; nefertite: boolean };

const CURTO = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const BOTAO = "flex h-11 flex-1 items-center justify-center rounded-lg px-4 font-titulo text-[0.95rem]";

export default async function Membro({ params }: PageProps<"/membro/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const s = await exigirMembro();
  const { data } = await s.supabase.rpc("perfil_publico", { uid: id });
  const [p] = await comAvatar(s.supabase, (data as Publico[] | null) ?? []);
  if (!p) notFound();
  const eu = id === s.user.id;
  const [{ data: sigo }, { data: bloqueei }, posts, { data: live }, { count }, { data: ornamentado }] = await Promise.all([
    s.supabase.from("follows").select("seguido").eq("seguidor", s.user.id).eq("seguido", id).maybeSingle(),
    s.supabase.from("blocks").select("bloqueado").eq("bloqueador", s.user.id).eq("bloqueado", id).maybeSingle(),
    carregarFeed(s, { espaco: "forum", autor: id }),
    liveLigada() ? s.supabase.from("lives").select("id, titulo").eq("dono", id).eq("estado", "ao_vivo").maybeSingle<{ id: string; titulo: string }>() : { data: null },
    s.supabase.from("stories").select("id", { count: "exact", head: true }).eq("autor", id).gt("expira_em", new Date().toISOString()),
    s.supabase.rpc("perfil_ornamentado", { uid: id }),
  ]);
  const ceu = [p.sol && `Sol em ${NOME_SIGNO[p.sol]}`, p.lua && `Lua em ${NOME_SIGNO[p.lua]}`, p.asc_signo && `Ascendente em ${NOME_SIGNO[p.asc_signo]}`].filter(Boolean);
  const stories = count ?? 0;
  const links = p.links ?? [];
  const foto = <Avatar nome={p.nome_exibicao} url={p.avatar_url} tamanho={160} />;
  const interesses = mostrarInteresses(p.interesses, eu ? [] : (s.perfil.interesses ?? []));
  // Quem não publica não carrega um zero no perfil: ficam os seguidores e quem a pessoa segue.
  const mural = p.casa || p.publicacoes > 0 || (eu && podePublicar(s.perfil));
  const numeros: [number, string][] = [...(mural ? [[p.publicacoes, p.publicacoes === 1 ? "publicação" : "publicações"] as [number, string]] : []), [p.seguidores, p.seguidores === 1 ? "seguidor" : "seguidores"], [p.seguindo, "seguindo"]];
  return (
    <div>
      <header className="perfil-topo">
        <div className="perfil-alto">
          {liveLigada() && <OuvirLives noAr={live ? [live.id] : []} dono={id} />}
          <Moldura ornamentada={ornamentado === true}>
            {live ? <Link href={`/live/${live.id}`} aria-label={eu ? "Voltar para a sua live" : `Assistir à live de ${p.nome_exibicao}`} className="ao-vivo">{foto}<b>Ao vivo</b></Link>
              : stories > 0 ? <Link href={`/stories/${id}?de=perfil`} aria-label={eu ? "Ver o seu story" : `Ver o story de ${p.nome_exibicao}`} className="moldura-story">{foto}</Link>
              : foto}
          </Moldura>
          <ul className="perfil-numeros" data-dois={!mural}>
            {numeros.map(([n, rotulo]) => { const centro = rotulo.startsWith("seguidor"); return (
              <li key={rotulo} data-centro={centro}>
                <span className="perfil-numero">{centro && ornamentado === true && <Louro lado="esquerdo" />}{n < 10_000 ? n.toLocaleString("pt-BR") : CURTO.format(n)}{centro && ornamentado === true && <Louro lado="direito" />}</span>
                <span className="perfil-rotulo">{rotulo}</span>
              </li>
            ); })}
          </ul>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <h1 className="perfil-nome" data-longo={[...p.nome_exibicao].length > 16}>{p.nome_exibicao}</h1>
          {ornamentado === true && <span className="flex shrink-0 flex-col items-center text-ouro"><OlhoRaiado className="w-[4.6rem] min-[400px]:w-[5.4rem]" /><span className="text-xs font-titulo">Admin</span></span>}
        </div>
        {p.bio && <p className="mt-1.5 font-leitura text-[1.25rem] leading-snug whitespace-pre-line wrap-anywhere text-pergaminho italic">{p.bio}</p>}
        {eu && !p.bio && <p className="mt-1.5 font-leitura text-lg text-cinza italic">Conte à tribo quem você é e o que ama estudar.</p>}
        {(ceu.length > 0 || p.capitulo) && <p className="mt-2 text-sm text-cinza">{[...ceu, p.capitulo && capitulo(p.capitulo).nome].filter(Boolean).join(", ")}</p>}
        {interesses.length > 0 && (
          <ul aria-label="Interesses" className="mt-4 flex flex-wrap gap-2">
            {interesses.map((i) => <li key={i.id} className="ficha ficha-parada perfil-ficha" data-ativa={i.comum}>{i.nome}{i.comum && <span className="sr-only"> (você também)</span>}</li>)}
          </ul>
        )}
        <LinksPerfil links={links} dona={p.nome_exibicao} />
        {eu && links.length === 0 && <Link href="/perfil/editar" className="mt-4 inline-block py-1 text-ouro underline-offset-4 hover:underline">Pôr WhatsApp, YouTube, TikTok ou outros links</Link>}
        {live && <Link href={`/live/${live.id}`} className="mt-4 flex min-h-12 items-center justify-center rounded-lg bg-[#c2382a] px-4 py-2 text-center font-titulo text-[0.95rem] text-balance text-white hover:brightness-110">{eu ? "Voltar para a sua live" : live.titulo ? `Assistir ao vivo: ${live.titulo}` : "Assistir ao vivo"}</Link>}
        {eu && !live && liveLigada() && !s.perfil.suspenso && <Link href="/live/nova" className="mt-4 flex min-h-12 items-center justify-center rounded-lg border border-bronze/50 px-4 py-2 text-center font-titulo text-pergaminho hover:border-ouro hover:text-ouro">Começar uma live</Link>}
        <div className="mt-4">
          {eu ? (
            <div className="flex gap-2.5">
              <Link href="/perfil/editar" className={`${BOTAO} border border-bronze/50 text-pergaminho hover:border-ouro`}>Editar perfil</Link>
              {podePublicar(s.perfil) && <Link href={s.perfil.voz ? "/admin/mural" : "/forum/novo"} className={`${BOTAO} bg-ouro text-noite hover:brightness-110`}>Publicar</Link>}
            </div>
          ) : (
            <AcoesMembro alvo={id} sigo={!!sigo} bloqueei={!!bloqueei} semMensagem={p.nefertite}><Denunciar alvoTipo="membro" alvoId={id} /></AcoesMembro>
          )}
          {p.nefertite && s.perfil.papel === "admin" && <Link href="/admin/nefertite" className="mt-2 inline-block py-1 text-ouro underline-offset-4 hover:underline">Publicar ou editar como Nefertite</Link>}
        </div>
        {eu && <MeuPercurso s={s} className="mt-6" />}
      </header>
      {(mural || bloqueei) && (
        <>
          <h2 className="sr-only">Publicações</h2>
          <Grade posts={posts} autor={id} vazio={eu ? "Seu mural está esperando a primeira foto." : bloqueei ? "Você bloqueou esta pessoa." : "Nada publicado ainda."} />
        </>
      )}
    </div>
  );
}

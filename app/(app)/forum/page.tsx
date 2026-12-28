import Link from "next/link";
import { redirect } from "next/navigation";
import { Bolinha } from "@/components/avisos/Bolinha";
import { Avatar } from "@/components/forum/Avatar";
import { Feed } from "@/components/forum/Feed";
import { IconeFoto, IconeMais } from "@/components/forum/Icones";
import { AvatarAoVivo, OuvirLives } from "@/components/live/AoVivo";
import { IconeVideo } from "@/components/midia/Icones";
import { IconeBusca, IconeMensagens } from "@/components/nav/icones";
import { videosNaoLidos } from "@/lib/estudos/consultas";
import { carregarFeed, meuAutor, pessoasDaTribo, vozesDoFeed } from "@/lib/forum/consultas";
import { falaNoFeed, podePublicar } from "@/lib/forum/casa";
import { livesNoAr } from "@/lib/live/consultas";
import { liveLigada } from "@/lib/live/servidor";
import type { FiltroFeed } from "@/lib/forum/tipos";
import { INTERESSES } from "@/lib/forum/interesses";
import { ehTema, enderecoTema, IDS_TEMAS } from "@/lib/forum/temas";
import { exigirMembro } from "@/lib/sessao";
import { rodaDeStories } from "@/lib/stories/consultas";

export const metadata = { title: "Fórum dos Despertos" };

const RODA = "flex w-[4.6rem] shrink-0 snap-start flex-col items-center gap-1.5 text-center text-xs text-cinza hover:text-pergaminho";

export default async function Forum({ searchParams }: PageProps<"/forum">) {
  const s = await exigirMembro();
  const params = await searchParams;
  // Avisos antigos apontam os vídeos para cá; hoje eles moram nas Aulas.
  if (typeof params.video === "string") redirect(`/forum/aulas?video=${encodeURIComponent(params.video)}#videos`);
  const seguindo = params.aba === "seguindo";
  const tema = ehTema(params.tema) ? params.tema : undefined;
  const souAnubis = s.perfil.voz;
  // Publicar no feed é dos ADMs; a tribo lê, ressoa e comenta.
  const publico = podePublicar(s.perfil), noFeed = falaNoFeed(s.perfil);
  const filtro: FiltroFeed = { espaco: "forum", aba: seguindo ? "seguindo" : "casa", tema };
  const [vozes, posts, eu, pessoas, { count: novas }, videos, lives, stories] = await Promise.all([
    vozesDoFeed(s),
    carregarFeed(s, filtro),
    meuAutor(s),
    pessoasDaTribo(s, undefined, 14),
    s.supabase.from("notificacoes").select("id", { count: "exact", head: true }).eq("tipo", "mensagem").is("lida_em", null),
    videosNaoLidos(s.supabase),
    livesNoAr(s),
    rodaDeStories(s, true),
  ]);
  const transmitindo = new Set(lives.map((l) => l.dono.id));
  const meu = stories.find((p) => p.id === eu.id);
  const deOutros = stories.filter((p) => p.id !== eu.id);
  const jaNaRoda = new Set([...transmitindo, ...deOutros.map((p) => p.id)]);
  const abaCls = (ativa: boolean) => `flex-1 border-b-2 py-3 text-center font-titulo text-[0.95rem] ${ativa ? "border-ouro text-ouro" : "border-transparent text-cinza hover:text-pergaminho"}`;
  return (
    <div className="mx-auto max-w-[40rem]">
      <header className="mb-4 flex items-center gap-1">
        <div className="min-w-0 flex-1"><h1 className="font-titulo text-[1.7rem] text-ouro">Fórum</h1><p className="text-sm text-cinza">Ideias e conversas da Escola</p></div>
        {publico && <Link href={souAnubis ? "/admin/mural" : "/forum/novo"} aria-label={noFeed ? "Publicar no feed" : "Publicar no meu perfil"} className="flex h-11 w-11 items-center justify-center text-pergaminho hover:text-ouro"><IconeMais /></Link>}
        <Link href="/mensagens" aria-label="Mensagens" className="relative flex h-11 w-11 items-center justify-center text-pergaminho hover:text-ouro">
          <IconeMensagens tamanho={25} />
          <Bolinha quantos={novas ?? 0} className="absolute top-2 right-1.5" />
        </Link>
        <Link href={`/membro/${eu.id}`} aria-label="Meu perfil" className="ml-1"><Avatar nome={eu.nome_exibicao} url={eu.avatar_url} tamanho={36} /></Link>
      </header>

      <nav aria-label="Stories e gente da tribo" className="roda-da-tribo">
        <div className={RODA}>
          <span className="meu-story">
            <Link href={meu ? `/stories/${eu.id}` : s.perfil.suspenso ? `/membro/${eu.id}` : "/stories/novo"} aria-label={meu ? "Ver o seu story" : "Publicar um story"}><Avatar nome={eu.nome_exibicao} url={eu.avatar_url} tamanho={56} anel={meu ? true : "visto"} /></Link>
            {!s.perfil.suspenso && <Link href="/stories/novo" aria-label="Novo story" tabIndex={meu ? 0 : -1}><span><IconeMais /></span></Link>}
          </span>
          <span>Seu story</span>
        </div>
        <Link href="/forum/pessoas" className={RODA}>
          <span className="flex h-[4.1rem] w-[4.1rem] items-center justify-center rounded-full border border-dashed border-bronze/70 text-ouro"><IconeBusca tamanho={24} /></span>
          <span>Buscar</span>
        </Link>
        {liveLigada() && !s.perfil.suspenso && !transmitindo.has(eu.id) && (
          <Link href="/live/nova" className={RODA}>
            <span className="flex h-[4.1rem] w-[4.1rem] items-center justify-center rounded-full border border-dashed border-bronze/70 text-ouro"><IconeVideo /></span>
            <span>Fazer live</span>
          </Link>
        )}
        {lives.map((l) => (
          <Link key={l.id} href={`/live/${l.id}`} className={RODA} title={l.titulo || undefined}>
            <AvatarAoVivo nome={l.dono.nome_exibicao} url={l.dono.avatar_url} tamanho={56} />
            <span className="w-full truncate pt-0.5 text-pergaminho">{l.dono.id === eu.id ? "Sua live" : l.dono.nome_exibicao}</span>
          </Link>
        ))}
        {liveLigada() && <OuvirLives noAr={lives.map((l) => l.id)} />}
        {deOutros.map((p) => (
          <Link key={`s-${p.id}`} href={`/stories/${p.id}`} className={RODA} aria-label={`Story de ${p.nome_exibicao}${p.novos ? "" : ", já visto"}`}>
            <Avatar nome={p.nome_exibicao} url={p.avatar_url} tamanho={56} anel={p.novos ? true : "visto"} />
            <span className={`w-full truncate ${p.novos ? "text-pergaminho" : ""}`}>{p.nome_exibicao}</span>
          </Link>
        ))}
        {pessoas.filter((p) => !jaNaRoda.has(p.id)).map((p) => (
          <Link key={p.id} href={`/membro/${p.id}`} className={RODA}>
            <span className="p-[5px]"><Avatar nome={p.nome_exibicao} url={p.avatar_url} tamanho={56} /></span>
            <span className="w-full truncate">{p.nome_exibicao}</span>
          </Link>
        ))}
      </nav>

      {publico && (noFeed || seguindo) && <Link href={souAnubis ? "/admin/mural" : "/forum/novo"} className="mt-4 flex items-center gap-3 rounded-full border border-bronze/35 py-2 pr-4 pl-2 text-cinza transition-colors hover:border-ouro/70 hover:text-pergaminho">
        <Avatar nome={eu.nome_exibicao} url={eu.avatar_url} tamanho={34} />
        <span className="min-w-0 flex-1 truncate font-leitura text-lg">{souAnubis ? "O que Anúbis diz à tribo hoje?" : "O que você viveu hoje?"}</span>
        <span className="text-ouro"><IconeFoto /></span>
      </Link>}

      <Link href="/escola" className="mt-5 block rounded-xl border border-bronze/30 px-4 py-3 text-pergaminho hover:border-ouro/60"><span className="font-titulo text-ouro">Sala de aula</span><span className="mt-1 block text-sm text-cinza">Mensagens e conversas da sua turma</span></Link>

      <nav className="mt-4 flex border-b border-bronze/25" aria-label="Partes do Fórum">
        <Link href={enderecoTema(tema)} className={abaCls(!seguindo)} aria-current={!seguindo ? "page" : undefined}>A Escola</Link>
        <Link href={enderecoTema(tema, true)} className={abaCls(seguindo)} aria-current={seguindo ? "page" : undefined}>Seguindo</Link>
        <Link href="/forum/aulas" className={`relative ${abaCls(false)}`}>Aulas<Bolinha quantos={videos.length} className="absolute top-2.5 left-[calc(50%+1.9rem)]" /></Link>
      </nav>
      <section className="forum-temas" aria-label="Explorar por tema">
        <div className="flex items-center justify-between gap-3"><h2 className="font-titulo text-sm text-pergaminho">Explorar temas</h2>{tema && <Link href={enderecoTema(undefined, seguindo)} className="text-xs text-cinza hover:text-ouro">Limpar filtro</Link>}</div>
        <nav className="forum-temas-lista" aria-label="Filtrar publicações por tema">
          <Link href={enderecoTema(undefined, seguindo)} className="forum-tema" data-ativo={!tema} aria-current={!tema ? "page" : undefined}>Todos</Link>
          {IDS_TEMAS.map((t) => <Link key={t} href={enderecoTema(t, seguindo)} className="forum-tema" data-ativo={tema === t} aria-current={tema === t ? "page" : undefined}>{INTERESSES[t]}</Link>)}
        </nav>
      </section>
      <Feed key={`${filtro.aba}-${tema ?? "todos"}`} posts={posts} {...filtro} vozes={vozes} vazio={tema ? `Ainda não há publicações sobre ${INTERESSES[tema]} nesta parte do Fórum.` : seguindo ? "Quando você seguir alguém, o que a pessoa publicar aparece aqui." : souAnubis ? "A tribo espera a sua primeira palavra." : "A Escola ainda não falou. Quando falar, é aqui que você lê e responde."} />
    </div>
  );
}

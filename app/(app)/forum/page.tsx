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
import { carregarFeed, meuAutor, pessoasDaTribo } from "@/lib/forum/consultas";
import { livesNoAr } from "@/lib/live/consultas";
import { liveLigada } from "@/lib/live/servidor";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Fórum dos Despertos" };

const RODA = "flex w-[4.6rem] shrink-0 snap-start flex-col items-center gap-1.5 text-center text-xs text-cinza hover:text-pergaminho";

export default async function Forum({ searchParams }: PageProps<"/forum">) {
  const s = await exigirMembro();
  const params = await searchParams;
  // Avisos antigos apontam os vídeos para cá; hoje eles moram nas Aulas.
  if (typeof params.video === "string") redirect(`/forum/aulas?video=${encodeURIComponent(params.video)}#videos`);
  const aba = params.aba === "seguindo" ? "seguindo" : "todos";
  const [posts, eu, pessoas, { count: novas }, videos, lives] = await Promise.all([
    carregarFeed(s, { espaco: "forum", aba }),
    meuAutor(s),
    pessoasDaTribo(s, undefined, 14),
    s.supabase.from("notificacoes").select("id", { count: "exact", head: true }).eq("tipo", "mensagem").is("lida_em", null),
    videosNaoLidos(s.supabase),
    livesNoAr(s),
  ]);
  const transmitindo = new Set(lives.map((l) => l.dono.id));
  const abaCls = (ativa: boolean) => `flex-1 border-b-2 py-3 text-center font-titulo text-[0.95rem] ${ativa ? "border-ouro text-ouro" : "border-transparent text-cinza hover:text-pergaminho"}`;
  return (
    <div className="mx-auto max-w-[34rem]">
      <header className="mb-4 flex items-center gap-1">
        <h1 className="min-w-0 flex-1 truncate font-titulo text-[1.7rem] text-ouro">Fórum</h1>
        <Link href="/forum/novo" aria-label="Publicar" className="flex h-11 w-11 items-center justify-center text-pergaminho hover:text-ouro"><IconeMais /></Link>
        <Link href="/mensagens" aria-label="Mensagens" className="relative flex h-11 w-11 items-center justify-center text-pergaminho hover:text-ouro">
          <IconeMensagens tamanho={25} />
          <Bolinha quantos={novas ?? 0} className="absolute top-2 right-1.5" />
        </Link>
        <Link href={`/membro/${eu.id}`} aria-label="Meu perfil" className="ml-1"><Avatar nome={eu.nome_exibicao} url={eu.avatar_url} tamanho={36} /></Link>
      </header>

      <nav aria-label="Gente da tribo" className="roda-da-tribo">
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
        {pessoas.filter((p) => !transmitindo.has(p.id)).map((p) => (
          <Link key={p.id} href={`/membro/${p.id}`} className={RODA}>
            <Avatar nome={p.nome_exibicao} url={p.avatar_url} tamanho={56} anel />
            <span className="w-full truncate">{p.nome_exibicao}</span>
          </Link>
        ))}
      </nav>

      <Link href="/forum/novo" className="mt-4 flex items-center gap-3 rounded-full border border-bronze/35 py-2 pr-4 pl-2 text-cinza transition-colors hover:border-ouro/70 hover:text-pergaminho">
        <Avatar nome={eu.nome_exibicao} url={eu.avatar_url} tamanho={34} />
        <span className="min-w-0 flex-1 truncate font-leitura text-lg">O que você viveu hoje?</span>
        <span className="text-ouro"><IconeFoto /></span>
      </Link>

      <nav className="mt-4 mb-6 flex border-b border-bronze/25" aria-label="Partes do Fórum">
        <Link href="/forum" className={abaCls(aba === "todos")} aria-current={aba === "todos" ? "page" : undefined}>Todos</Link>
        <Link href="/forum?aba=seguindo" className={abaCls(aba === "seguindo")} aria-current={aba === "seguindo" ? "page" : undefined}>Seguindo</Link>
        <Link href="/forum/aulas" className={`relative ${abaCls(false)}`}>Aulas<Bolinha quantos={videos.length} className="absolute top-2.5 left-[calc(50%+1.9rem)]" /></Link>
      </nav>
      <Feed key={aba} posts={posts} espaco="forum" aba={aba} vazio={aba === "seguindo" ? "Quando você seguir alguém, o que a pessoa publicar aparece aqui." : "Ninguém publicou ainda. A primeira foto pode ser a sua."} />
    </div>
  );
}

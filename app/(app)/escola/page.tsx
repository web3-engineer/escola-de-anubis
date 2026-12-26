import Link from "next/link";
import { Avatar } from "@/components/forum/Avatar";
import { OuvirLives } from "@/components/live/AoVivo";
import { Escrever } from "@/components/escola/Escrever";
import { Matricular } from "@/components/escola/Matricular";
import { PublicarTurma } from "@/components/escola/PublicarTurma";
import { OuvirTurma } from "@/components/escola/OuvirTurma";
import { autoresDe } from "@/lib/forum/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Sala de aula" };
type Sala = { id: string; nome: string };
type Matricula = { sala_id: string; papel: "professor" | "aluno" };
type Post = { id: string; sala_id: string; autor: string; texto: string; tipo: "recado" | "anotacao" | "arquivo"; arquivo_nome: string | null; arquivo_tamanho: number | null; criado_em: string };
type Presente = { sala_id: string; user_id: string; papel: "professor" | "aluno" };
type AulaAoVivo = { id: string; dono: string; sala_aula_id: string; titulo: string };
type Resposta = { id: string; post_id: string; autor: string; texto: string; criado_em: string };

export default async function Escola() {
  const s = await exigirMembro();
  const [{ data: salas, error }, { data: matriculas }] = await Promise.all([
    s.supabase.from("salas_aula").select("id, nome").order("nome"),
    s.supabase.from("salas_aula_membros").select("sala_id, papel").eq("user_id", s.user.id),
  ]);
  const lista = (salas ?? []) as Sala[];
  const ids = lista.map((x) => x.id);
  const { data: posts } = ids.length ? await s.supabase.from("salas_aula_posts").select("id, sala_id, autor, texto, tipo, arquivo_nome, arquivo_tamanho, criado_em").in("sala_id", ids).order("criado_em", { ascending: false }).limit(100) : { data: [] };
  const publicacoes = (posts ?? []) as Post[];
  const { data: respostas } = publicacoes.length ? await s.supabase.from("salas_aula_respostas").select("id, post_id, autor, texto, criado_em").in("post_id", publicacoes.map((p) => p.id)).order("criado_em") : { data: [] };
  const comentarios = (respostas ?? []) as Resposta[];
  const minhasTurmas = ((matriculas ?? []) as Matricula[]).filter((m) => m.papel === "professor").map((m) => m.sala_id);
  const [listaAlunos, lives, transmissao] = await Promise.all([
    minhasTurmas.length ? s.supabase.from("salas_aula_membros").select("sala_id, user_id, papel").in("sala_id", minhasTurmas) : Promise.resolve({ data: [] }),
    ids.length ? s.supabase.from("lives").select("id, dono, sala_aula_id, titulo").in("sala_aula_id", ids).eq("estado", "ao_vivo") : Promise.resolve({ data: [] }),
    s.supabase.from("salas_aula_transmissoes").select("sala_id").eq("professor", s.user.id).maybeSingle<{ sala_id: string }>(),
  ]);
  const presencas = (listaAlunos.data ?? []) as Presente[];
  const noAr = (lives.data ?? []) as AulaAoVivo[];
  const autor = await autoresDe(s, [...publicacoes, ...comentarios].map((p) => p.autor).concat(presencas.map((m) => m.user_id), noAr.map((l) => l.dono)));
  const papeis = new Map(((matriculas ?? []) as Matricula[]).map((m) => [m.sala_id, m.papel]));
  const data = (d: string) => new Date(d).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });
  return <div className="mx-auto max-w-2xl pb-12">
    <Link href="/forum" className="text-sm text-cinza hover:text-pergaminho">← Fórum</Link>
    <OuvirLives noAr={noAr.map((l) => l.id)} />
    <OuvirTurma />
    <header className="mt-5 border-b border-bronze/30 pb-6">
      <p className="font-leitura text-lg text-cinza">Um espaço para aprender juntos</p>
      <h1 className="mt-1 font-titulo text-3xl text-ouro">Sala de aula</h1>
      <p className="mt-3 max-w-xl leading-relaxed text-pergaminho/80">Acompanhe as mensagens da sua professora e converse com sua turma. Compartilhe recados, anotações e arquivos com os participantes da sua turma.</p>
    </header>
    {error ? <p role="alert" className="mt-8 text-pergaminho">Não foi possível carregar suas salas. Tente novamente mais tarde.</p> : lista.length === 0 ? <div className="mt-8 rounded-2xl border border-bronze/30 p-6"><h2 className="font-titulo text-xl text-ouro">Sua sala aparecerá aqui</h2><p className="mt-2 text-pergaminho/75">Quando você for matriculado em uma turma, encontrará aqui as mensagens e conversas dela.</p></div> : lista.map((sala) => <section key={sala.id} className="mt-8" aria-labelledby={`sala-${sala.id}`}>
      <div className="flex items-baseline justify-between gap-3"><h2 id={`sala-${sala.id}`} className="font-titulo text-2xl text-ouro">{sala.nome}</h2><span className="text-sm text-cinza">{papeis.get(sala.id) === "professor" ? "Professor" : "Aluno"}</span></div>
      {noAr.filter((l) => l.sala_aula_id === sala.id).map((l) => <Link key={l.id} href={`/live/${l.id}`} className="mt-4 block rounded-xl bg-[#9d2e26] px-4 py-3 text-white"><span className="font-titulo">Ao vivo com {autor(l.dono).nome_exibicao}</span><span className="mt-1 block text-sm">{l.titulo || "Entrar na aula"}</span></Link>)}
      {papeis.get(sala.id) === "professor" && <><Matricular sala={sala.id} /><details className="mt-3 rounded-xl border border-bronze/30 p-4"><summary className="cursor-pointer font-titulo text-ouro">Alunos da turma ({presencas.filter((m) => m.sala_id === sala.id && m.papel === "aluno").length})</summary><ul className="mt-3 space-y-2 text-pergaminho">{presencas.filter((m) => m.sala_id === sala.id && m.papel === "aluno").map((m) => <li key={m.user_id}>{autor(m.user_id).nome_exibicao}</li>)}</ul></details></>}
      <PublicarTurma sala={sala.id} podeTransmitir={transmissao.data?.sala_id === sala.id} live={noAr.find((l) => l.sala_aula_id === sala.id)?.id} />
      {publicacoes.filter((p) => p.sala_id === sala.id).length === 0 && <p className="mt-5 text-pergaminho/70">As publicações da turma vão aparecer aqui.</p>}
      <div className="mt-5 space-y-4">{publicacoes.filter((p) => p.sala_id === sala.id).map((p) => { const pessoa = autor(p.autor); return <article key={p.id} className="rounded-2xl border border-bronze/30 bg-noite/50 p-5">
        <header className="flex items-center gap-3"><Avatar nome={pessoa.nome_exibicao} url={pessoa.avatar_url} tamanho={40} /><div><p className="font-titulo text-ouro">{pessoa.nome_exibicao}</p><time dateTime={p.criado_em} className="text-xs text-cinza">{data(p.criado_em)}</time></div></header>
        <p className="mt-3 text-xs text-cinza">{p.tipo === "anotacao" ? "Anotação" : p.tipo === "arquivo" ? "Arquivo" : "Recado"}</p>
        {p.texto && <p className="mt-2 whitespace-pre-wrap break-words leading-relaxed text-pergaminho">{p.texto}</p>}
        {p.tipo === "arquivo" && p.arquivo_nome && <a href={`/api/escola/arquivo/${p.id}`} className="mt-4 flex items-center gap-3 rounded-xl border border-bronze/35 p-3 text-ouro hover:border-ouro"><span aria-hidden>↓</span><span className="min-w-0 flex-1 break-words">{p.arquivo_nome}</span><span className="shrink-0 text-xs text-cinza">{p.arquivo_tamanho ? `${(p.arquivo_tamanho / 1024 / 1024).toFixed(1)} MB` : ""}</span></a>}
        <div className="mt-5 space-y-3 border-t border-bronze/20 pt-4">{comentarios.filter((c) => c.post_id === p.id).map((c) => { const a = autor(c.autor); return <div key={c.id} className="flex gap-3"><Avatar nome={a.nome_exibicao} url={a.avatar_url} tamanho={30} /><div><p className="text-sm text-ouro">{a.nome_exibicao}</p><p className="whitespace-pre-wrap break-words text-sm text-pergaminho/90">{c.texto}</p></div></div>; })}</div>
        <Escrever id={p.id} resposta />
      </article>; })}</div>
    </section>)}
  </div>;
}

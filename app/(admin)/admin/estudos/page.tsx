import { NavAdmin } from "@/components/admin/NavAdmin";
import { salvarModulo } from "@/lib/estudos/acoes";
import { modulos, type Modulo } from "@/lib/estudos/consultas";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Admin · Estudos" };
const campo = "mt-1 w-full rounded-lg border border-bronze/40 bg-carvao/70 px-3 py-2 text-pergaminho focus:border-ouro";
function Formulario({ modulo }: { modulo?: Modulo }) {
  return <form action={salvarModulo} className="space-y-4">
    <input type="hidden" name="id" value={modulo?.id ?? ""} />
    <label className="block text-sm text-ouro">Título<input className={campo} name="titulo" defaultValue={modulo?.titulo} required maxLength={120} /></label>
    <label className="block text-sm text-ouro">Tipo<select className={campo} name="tipo" defaultValue={modulo?.tipo ?? "curso"}><option value="curso">Curso</option><option value="leitura">Leitura</option><option value="video">Vídeo</option><option value="transmissao">Transmissão</option></select></label>
    <label className="block text-sm text-ouro">Apresentação<input className={campo} name="descricao" defaultValue={modulo?.descricao} maxLength={400} /></label>
    <label className="block text-sm text-ouro">Conteúdo<textarea className={campo} name="conteudo" defaultValue={modulo?.conteudo} rows={7} maxLength={30000} /><span className="text-xs text-cinza">Você pode usar formatação Markdown.</span></label>
    <label className="block text-sm text-ouro">Link do YouTube<input className={campo} name="youtube" type="url" defaultValue={modulo?.youtube_id ? `https://www.youtube.com/watch?v=${modulo.youtube_id}` : ""} placeholder="https://www.youtube.com/watch?v=…" /><span className="text-xs text-cinza">Obrigatório para vídeo ou transmissão. Atualize o link quando criar uma nova live.</span></label>
    <label className="block text-sm text-ouro">Ordem<input className={campo} type="number" name="ordem" defaultValue={modulo?.ordem ?? 0} min={-10000} max={10000} /></label>
    <label className="flex items-center gap-2 text-sm text-pergaminho"><input type="checkbox" name="publicado" defaultChecked={modulo?.publicado} /> Publicar no fórum</label>
    <button className="rounded-lg border border-ouro/60 px-5 py-2 font-titulo text-ouro hover:bg-ouro/10" type="submit">Salvar conteúdo</button>
  </form>;
}
export default async function AdminEstudos({ searchParams }: { searchParams: Promise<{ erro?: string; salvo?: string }> }) {
  const s = await exigirAdmin();
  if (s.perfil.suspenso) return <p>Acesso indisponível.</p>;
  const [lista, params] = await Promise.all([modulos(s.supabase, true), searchParams]);
  return <div className="space-y-6"><h1 className="font-titulo text-3xl text-ouro">Cursos e leituras</h1><NavAdmin atual="/admin/estudos" />
    <p className="font-leitura text-lg text-pergaminho/90">Crie conteúdos para o fórum. Os rascunhos aparecem somente para administradores.</p>
    {params.erro && <p role="alert" className="text-brasa">Não foi possível salvar. Confira os campos e o link do YouTube e tente novamente.</p>}
    {params.salvo && <p role="status" className="text-ouro">Conteúdo salvo.</p>}
    <details className="vidro p-5"><summary className="cursor-pointer font-titulo text-ouro">Criar conteúdo</summary><div className="mt-5"><Formulario /></div></details>
    <section className="space-y-3"><h2 className="font-titulo text-xl text-ouro">Conteúdos da Escola</h2>{lista.length === 0 && <p className="text-cinza">Nenhum conteúdo criado ainda.</p>}{lista.map((m) => <details className="vidro p-5" key={m.id}><summary className="cursor-pointer font-titulo text-ouro">{m.titulo} <span className="text-xs text-cinza">· {m.publicado ? "Publicado" : "Rascunho"}</span></summary><div className="mt-5"><Formulario modulo={m} /></div></details>)}</section>
  </div>;
}

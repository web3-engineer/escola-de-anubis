import Link from "next/link";
import { FormProduto } from "@/components/admin/FormProduto";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { todosOsProdutos } from "@/lib/loja/consultas";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Admin · Loja" };

const semAcento = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export default async function AdminLoja({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const s = await exigirAdmin();
  const [{ q = "" }, produtos] = await Promise.all([searchParams, todosOsProdutos(s.supabase)]);
  const categorias = [...new Set(produtos.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, "pt"));
  const termo = semAcento(q.trim());
  const lista = termo ? produtos.filter((p) => semAcento(`${p.nome} ${p.categoria}`).includes(termo)) : produtos;
  const publicados = produtos.filter((p) => p.publicado).length;
  // Produto novo entra na frente da vitrine.
  const ordemInicial = produtos.length ? Math.max(-100000, Math.min(...produtos.map((p) => p.ordem)) - 1) : 0;
  return (
    <div className="space-y-6">
      <h1 className="font-titulo text-3xl text-ouro">Loja</h1>
      <NavAdmin atual="/admin/loja" />
      <p className="font-leitura text-lg text-pergaminho/90">
        {produtos.length} produtos, {publicados} publicados. Os rascunhos só aparecem aqui. <Link href="/loja" className="text-ouro underline-offset-4 hover:underline">Ver a loja ↗</Link>
      </p>
      <details className="vidro p-5"><summary className="cursor-pointer font-titulo text-ouro">Novo produto</summary><div className="mt-5"><FormProduto categorias={categorias} ordemInicial={ordemInicial} /></div></details>
      <form action="/admin/loja" role="search" className="flex gap-3">
        <label htmlFor="busca-produto" className="sr-only">Buscar produto</label>
        <input id="busca-produto" name="q" defaultValue={q} placeholder="Buscar por nome ou categoria" className="w-full rounded-lg border border-bronze/40 bg-carvao/70 px-3 py-2 text-pergaminho focus:border-ouro" />
        <button type="submit" className="rounded-lg border border-bronze/50 px-4 text-sm text-pergaminho hover:border-ouro">Buscar</button>
      </form>
      <section className="space-y-3" aria-label="Produtos">
        {lista.length === 0 && <p className="text-cinza">{termo ? "Nenhum produto com essa busca." : "Nenhum produto ainda."}</p>}
        {lista.map((p) => (
          <details key={p.id} className="vidro p-5">
            <summary className="flex cursor-pointer items-center gap-3">
              {p.imagens[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.imagens[0]} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
              ) : (
                <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-bronze/30 text-ouro/50">✧</span>
              )}
              <span className="font-titulo text-ouro">{p.nome}</span>
              <span className="text-xs text-cinza">· {p.categoria} · {p.publicado ? "Publicado" : "Rascunho"}</span>
            </summary>
            <div className="mt-5"><FormProduto produto={p} categorias={categorias} /></div>
          </details>
        ))}
      </section>
    </div>
  );
}

import Link from "next/link";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { Painel } from "@/components/ui/Painel";
import { moderar } from "@/lib/admin/acoes";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Denúncias · Admin" };

type Rep = { id: string; alvo_tipo: "post" | "comment" | "membro"; alvo_id: string; motivo: string; criado_em: string };

export default async function Denuncias() {
  const s = await exigirAdmin();
  const { data } = await s.supabase.from("reports").select("id, alvo_tipo, alvo_id, motivo, criado_em").eq("status", "aberta").order("criado_em");
  const lista = (data ?? []) as Rep[];
  const trechos = new Map<string, string>();
  for (const r of lista) {
    if (r.alvo_tipo === "membro") continue;
    const { data: alvo } = await s.supabase.from(r.alvo_tipo === "post" ? "posts" : "comments").select("texto").eq("id", r.alvo_id).maybeSingle<{ texto: string }>();
    trechos.set(r.id, alvo?.texto ?? "(já removido)");
  }
  const botao = (r: Rep, acao: "ocultar" | "remover" | "suspender" | "resolver", rotulo: string) => (
    <form action={moderar.bind(null, r.id, acao)}><button type="submit" className="text-sm text-cinza hover:text-ouro">{rotulo}</button></form>
  );
  return (
    <div>
      <h1 className="mb-6 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Denúncias</h1>
      <NavAdmin atual="/admin/denuncias" />
      {lista.length === 0 && <p className="text-cinza italic">Nenhuma denúncia aberta.</p>}
      <ul className="space-y-4">
        {lista.map((r) => (
          <li key={r.id}>
            <Painel>
              <p className="text-sm text-cinza">{r.alvo_tipo} · {r.criado_em.slice(0, 16).replace("T", " ")}</p>
              <p className="mt-1 font-leitura text-lg text-pergaminho">Motivo: {r.motivo}</p>
              {trechos.has(r.id) && <blockquote className="mt-2 line-clamp-4 border-l-2 border-bronze/50 pl-3 text-pergaminho/95">{trechos.get(r.id)}</blockquote>}
              {r.alvo_tipo === "post" && <Link href={`/forum/p/${r.alvo_id}`} className="text-sm text-ouro hover:underline">Abrir relato</Link>}
              {r.alvo_tipo === "membro" && <Link href={`/membro/${r.alvo_id}`} className="text-sm text-ouro hover:underline">Abrir perfil</Link>}
              <div className="mt-3 flex flex-wrap gap-5">
                {r.alvo_tipo !== "membro" && botao(r, "ocultar", "Ocultar")}
                {r.alvo_tipo !== "membro" && botao(r, "remover", "Remover")}
                {botao(r, "suspender", "Suspender autor")}
                {botao(r, "resolver", "Arquivar sem ação")}
              </div>
            </Painel>
          </li>
        ))}
      </ul>
    </div>
  );
}

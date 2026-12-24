import Link from "next/link";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { Painel } from "@/components/ui/Painel";
import { moderar } from "@/lib/admin/acoes";
import { assinarFotos } from "@/lib/forum/fotos";
import { CAMPOS_MIDIA, prontaParaTela, type LinhaMidia } from "@/lib/midia/consultas";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Denúncias · Admin" };

type Rep = { id: string; alvo_tipo: "post" | "comment" | "membro" | "mensagem" | "live" | "live_comentario" | "story"; alvo_id: string; trecho: string | null; motivo: string; criado_em: string };

const NOME_ALVO: Record<Rep["alvo_tipo"], string> = { post: "Publicação", comment: "Comentário", membro: "Pessoa", mensagem: "Mensagem privada", live: "Live", live_comentario: "Comentário de live", story: "Story" };

export default async function Denuncias() {
  const s = await exigirAdmin();
  const { data } = await s.supabase.from("reports").select("id, alvo_tipo, alvo_id, trecho, motivo, criado_em").eq("status", "aberta").order("criado_em");
  const lista = (data ?? []) as Rep[];
  const trechos = new Map<string, string>();
  const imagens = new Map<string, { tipo: "foto" | "video"; url: string }>();
  for (const r of lista) {
    if (r.alvo_tipo === "membro") continue;
    if (r.alvo_tipo === "story") {
      const { data: st } = await s.supabase.from("stories").select(`foto, midias(${CAMPOS_MIDIA})`).eq("id", r.alvo_id).maybeSingle();
      const l = st as unknown as { foto: string | null; midias: LinhaMidia | null } | null;
      const foto = l?.foto ? (await assinarFotos(s.supabase, [l.foto])).get(l.foto) : undefined;
      if (foto) imagens.set(r.id, { tipo: "foto", url: foto });
      else if (l?.midias) imagens.set(r.id, { tipo: "video", url: prontaParaTela(l.midias).url });
    }
    if (r.alvo_tipo === "story" || r.alvo_tipo === "mensagem" || r.alvo_tipo === "live" || r.alvo_tipo === "live_comentario") {
      trechos.set(r.id, r.trecho ?? "(sem texto)");
      continue;
    }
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
              <p className="text-sm text-cinza">{NOME_ALVO[r.alvo_tipo]} · {r.criado_em.slice(0, 16).replace("T", " ")}</p>
              <p className="mt-1 font-leitura text-lg text-pergaminho">Motivo: {r.motivo}</p>
              {trechos.has(r.id) && <blockquote className="mt-2 line-clamp-4 border-l-2 border-bronze/50 pl-3 text-pergaminho/95">{trechos.get(r.id)}</blockquote>}
              {imagens.get(r.id)?.tipo === "video" && <video src={imagens.get(r.id)!.url} controls playsInline preload="metadata" className="mt-3 max-h-96 rounded-lg" />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {imagens.get(r.id)?.tipo === "foto" && <img src={imagens.get(r.id)!.url} alt="Story denunciado" className="mt-3 max-h-96 rounded-lg" />}
              {r.alvo_tipo === "story" && !imagens.has(r.id) && <p className="mt-2 text-sm text-cinza">Este story já saiu do ar.</p>}
              {r.alvo_tipo === "post" && <Link href={`/forum/p/${r.alvo_id}`} className="text-sm text-ouro hover:underline">Abrir publicação</Link>}
              {r.alvo_tipo === "membro" && <Link href={`/membro/${r.alvo_id}`} className="text-sm text-ouro hover:underline">Abrir perfil</Link>}
              {r.alvo_tipo === "live" && <Link href={`/live/${r.alvo_id}`} className="text-sm text-ouro hover:underline">Abrir live</Link>}
              <div className="mt-3 flex flex-wrap gap-5">
                {(r.alvo_tipo === "post" || r.alvo_tipo === "comment") && botao(r, "ocultar", "Ocultar")}
                {r.alvo_tipo !== "membro" && botao(r, "remover", r.alvo_tipo === "live" ? "Encerrar a live" : "Remover")}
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

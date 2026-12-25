import Link from "next/link";
import { redirect } from "next/navigation";
import { IconeVoltar } from "@/components/forum/Icones";
import { Curadoria } from "@/components/vender/Curadoria";
import { exigirMembro } from "@/lib/sessao";
import { mensagensDaCuradoria, meuCadastro } from "@/lib/vender/consultas";

export const metadata = { title: "Curadoria" };

const ESTADO = { conversa: "Pedido em análise. A resposta chega por aqui.", aceito: "Você foi aceito e já pode vender.", recusado: "Pedido recusado" };

export default async function ConversaCuradoria() {
  const s = await exigirMembro();
  const [cadastro, mensagens] = await Promise.all([meuCadastro(s.supabase, s.user.id), mensagensDaCuradoria(s.supabase, s.user.id)]);
  if (!cadastro) redirect("/recomendacoes/vender");
  const topo = (
    <header className="flex items-center gap-3 border-b border-bronze/25 px-3 py-2.5">
      <Link href={cadastro.estado === "aceito" ? "/recomendacoes/vender" : "/recomendacoes"} aria-label="Voltar" className="flex h-11 w-9 items-center justify-center text-pergaminho hover:text-ouro"><IconeVoltar /></Link>
      <div className="min-w-0 flex-1">
        <h1 className="font-titulo text-[1.05rem] leading-tight text-pergaminho">Curadoria da Escola</h1>
        <p className="text-sm text-cinza">{ESTADO[cadastro.estado]}</p>
      </div>
      {cadastro.estado === "aceito" && <Link href="/recomendacoes/vender/produto" className="flex h-10 shrink-0 items-center rounded-lg bg-ouro px-4 font-titulo text-[0.9rem] text-noite hover:brightness-110">Pôr produto</Link>}
    </header>
  );
  return <Curadoria className="conversa" vendedor={s.user.id} iniciais={mensagens} escola={false} topo={topo} encerrada={cadastro.estado === "recusado" ? <p className="py-2 text-center text-sm text-balance text-cinza">A curadoria não aceitou o pedido, e a conversa foi encerrada. Se ela reabrir, você recebe um aviso.</p> : undefined} />;
}

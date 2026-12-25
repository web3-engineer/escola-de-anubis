import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DecidirCuradoria } from "@/components/admin/DecidirCuradoria";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { Curadoria } from "@/components/vender/Curadoria";
import { exigirAdmin } from "@/lib/sessao";
import { formatarCnpj } from "@/lib/vender/cnpj";
import { mensagensDaCuradoria, meuCadastro } from "@/lib/vender/consultas";

export const metadata = { title: "Curadoria · Admin" };

const ESTADO = { conversa: "Em conversa", aceito: "Vende na Escola", recusado: "Recusado" };

export default async function ConversaComCandidato({ params }: PageProps<"/admin/curadoria/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const s = await exigirAdmin();
  // Um ADM que também vende conversa como qualquer pessoa: quem decide é outro ADM.
  if (id === s.user.id) redirect("/recomendacoes/vender/conversa");
  const [c, mensagens] = await Promise.all([meuCadastro(s.supabase, id), mensagensDaCuradoria(s.supabase, id)]);
  if (!c) notFound();
  return (
    <div className="space-y-5">
      <NavAdmin atual="/admin/curadoria" />
      <Link href="/admin/curadoria" className="inline-block py-1 text-cinza hover:text-pergaminho">← Curadoria</Link>
      <div className="grid gap-4 sm:grid-cols-[1fr_19rem] sm:items-center">
        <div>
          <h1 className="font-titulo text-[1.6rem] leading-tight text-ouro">{c.nome}</h1>
          <p className="mt-1 text-cinza">{ESTADO[c.estado]}, {c.tipo === "empresa" ? `empresa, CNPJ ${formatarCnpj(c.cnpj!)}` : "pessoa"}. <Link href={`/membro/${id}`} className="text-ouro underline-offset-4 hover:underline">Ver o perfil</Link></p>
        </div>
        <DecidirCuradoria vendedor={id} nome={c.nome} estado={c.estado} />
      </div>
      <Curadoria className="curadoria-painel" vendedor={id} iniciais={mensagens} escola encerrada={c.estado === "recusado" ? <p className="py-2 text-center text-sm text-cinza">Conversa encerrada. Reabra para voltar a escrever.</p> : undefined} />
    </div>
  );
}

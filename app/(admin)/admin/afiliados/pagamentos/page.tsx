import Link from "next/link";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { PagamentosAfiliados, type LinhaPagamento } from "@/components/admin/PagamentosAfiliados";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Admin · Pagamentos de afiliados" };

type Linha = {
  afiliado_id: string; codinome: string | null; nome_completo: string | null; cpf: string | null;
  pix_tipo: string | null; pix_chave: string | null; valor_centavos: number; motivo: string; pagamentos: number;
};

export default async function AdminPagamentosAfiliados() {
  const s = await exigirAdmin();
  const { data, error } = await s.supabase.rpc("afiliados_a_pagar");
  if (error) throw error;
  const linhas: LinhaPagamento[] = ((data ?? []) as Linha[]).map((l) => ({
    afiliadoId: l.afiliado_id,
    codinome: l.codinome,
    nome: l.nome_completo,
    cpf: l.cpf,
    pixTipo: l.pix_tipo,
    pixChave: l.pix_chave,
    valor: Number(l.valor_centavos),
    motivo: l.motivo,
    pagamentos: Number(l.pagamentos),
  }));
  return (
    <div className="space-y-6">
      <h1 className="font-titulo text-3xl text-ouro">Pagamentos de afiliados</h1>
      <NavAdmin atual="/admin/afiliados" />
      <p><Link href="/admin/afiliados" className="text-ouro underline-offset-4 hover:underline">← Afiliados</Link></p>
      <p className="font-leitura text-lg text-pergaminho/90">Pague pelo banco e depois marque como pago. O membro recebe um aviso no app.</p>
      <PagamentosAfiliados linhas={linhas} />
    </div>
  );
}

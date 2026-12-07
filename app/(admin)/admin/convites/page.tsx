import { NavAdmin } from "@/components/admin/NavAdmin";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import { gerarConvite, revogarConvite } from "@/lib/admin/acoes";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Convites · Admin" };

const expirou = (iso: string | null) => !!iso && Date.parse(iso) < Date.now();

type Convite = { codigo: string; criador: { codinome: string | null } | null; nota: string | null; usado_por: string | null; usado_em: string | null; expira_em: string | null; revogado: boolean; criado_em: string };

export default async function Convites() {
  const s = await exigirAdmin();
  const { data } = await s.supabase.from("invites").select("codigo, criador:profiles!invites_criado_por_fkey(codinome), nota, usado_por, usado_em, expira_em, revogado, criado_em").order("criado_em", { ascending: false }).limit(100);
  const estado = (c: Convite) =>
    c.revogado ? "revogado" : c.usado_por ? `usado em ${c.usado_em?.slice(0, 10)}` : expirou(c.expira_em) ? "expirado" : `válido até ${c.expira_em?.slice(0, 10) ?? "sempre"}`;
  return (
    <div>
      <h1 className="mb-6 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Convites</h1>
      <NavAdmin atual="/admin/convites" />
      <Painel className="mb-8">
        <form action={gerarConvite} className="grid items-end gap-4 sm:grid-cols-[1fr_8rem_auto]">
          <div><Rotulo htmlFor="nota">Para quem (nota)</Rotulo><Entrada id="nota" name="nota" maxLength={120} placeholder="Ex.: Ana, do grupo de estudos" /></div>
          <div><Rotulo htmlFor="dias">Vale por (dias)</Rotulo><Entrada id="dias" name="dias" type="number" min={1} max={90} defaultValue={14} /></div>
          <Botao type="submit">Gerar convite</Botao>
        </form>
      </Painel>
      <ul className="divide-y divide-bronze/20 border-y border-bronze/20">
        {((data ?? []) as unknown as Convite[]).map((c) => (
          <li key={c.codigo} className="flex flex-wrap items-center gap-4 py-3">
            <code className="font-titulo tracking-[0.1em] text-ouro select-all">{c.codigo}</code>
            <span className="text-sm text-pergaminho/95">{c.nota}</span>
            {c.criador?.codinome && <span className="text-sm text-cinza">de {c.criador.codinome}</span>}
            <span className="ml-auto text-sm text-cinza">{estado(c)}</span>
            {!c.revogado && !c.usado_por && (
              <form action={revogarConvite.bind(null, c.codigo)}><button type="submit" className="text-sm text-cinza hover:text-brasa">Revogar</button></form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

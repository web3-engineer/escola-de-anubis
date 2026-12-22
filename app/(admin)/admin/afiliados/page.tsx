import Link from "next/link";
import { ConfigAfiliados } from "@/components/admin/ConfigAfiliados";
import { AlternarPrograma, TestarConexao } from "@/components/admin/IntegracaoShopee";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { formatarReais } from "@/lib/afiliados/formato";
import { credenciaisShopee } from "@/lib/afiliados/shopee";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Admin · Afiliados" };

type Estado = { aberto: boolean; porcentagem: number; minimo_centavos: number; conexao_ok: boolean };
type Busca = { id: number; inicio: string; fim: string | null; conversoes: number | null; itens: number | null; erro: string | null };
type Resumo = {
  afiliado_id: string; codinome: string | null; entrou_em: string | null; situacao: string;
  liberado: number; a_confirmar: number; cliques: number; vendas: number;
};

const DATA_HORA = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
const quando = (iso: string | null) => (iso ? DATA_HORA.format(new Date(iso)) : "—");
const SITUACAO: Record<string, string> = { ativo: "Ativo", saiu: "Saiu", suspenso: "Suspenso", conta_apagada: "Conta apagada" };
const reaisEmTexto = (centavos: number) => (centavos / 100).toFixed(2).replace(".", ",");

export default async function AdminAfiliados() {
  const s = await exigirAdmin();
  const [estadoR, conexaoR, buscasR, resumoR] = await Promise.all([
    s.supabase.rpc("afiliados_estado"),
    s.supabase.from("config").select("valor").eq("chave", "afiliados_conexao_ok_em").maybeSingle<{ valor: string }>(),
    s.supabase.from("afiliados_buscas").select("id, inicio, fim, conversoes, itens, erro").order("inicio", { ascending: false }).limit(10),
    s.supabase.rpc("afiliados_resumo"),
  ]);
  for (const r of [estadoR, conexaoR, buscasR, resumoR]) if (r.error) throw r.error;
  const estado = ((estadoR.data ?? []) as Estado[])[0] ?? { aberto: false, porcentagem: 50, minimo_centavos: 5000, conexao_ok: false };
  const credenciais = credenciaisShopee() !== null;
  const conexaoEm = conexaoR.data?.valor ?? null;
  const buscas = (buscasR.data ?? []) as Busca[];
  const resumo = (resumoR.data ?? []) as Resumo[];
  const impedimento = !credenciais
    ? "Para abrir, coloque SHOPEE_APP_ID e SHOPEE_SECRET no servidor e publique de novo."
    : !conexaoEm
      ? "Para abrir, teste a conexão com a Shopee primeiro."
      : null;
  const situacaoPrograma = estado.aberto
    ? credenciais
      ? "Aberto: membros podem entrar e gerar links."
      : "Marcado como aberto, mas fechado para os membros porque faltam as credenciais da Shopee no servidor."
    : "Fechado: ninguém novo entra e os links não são gerados. Quem já é afiliado vê os resultados.";

  return (
    <div className="space-y-6">
      <h1 className="font-titulo text-3xl text-ouro">Afiliados</h1>
      <NavAdmin atual="/admin/afiliados" />

      <section className="vidro space-y-4 p-5" aria-labelledby="af-programa">
        <h2 id="af-programa" className="font-titulo text-xl">Programa</h2>
        <p className="font-leitura text-lg text-pergaminho/90">{situacaoPrograma}</p>
        <AlternarPrograma aberto={estado.aberto} impedimento={impedimento} />
        <p>
          <Link href="/admin/afiliados/pagamentos" className="text-ouro underline-offset-4 hover:underline">Pagamentos →</Link>
        </p>
      </section>

      <section className="vidro space-y-4 p-5" aria-labelledby="af-config">
        <h2 id="af-config" className="font-titulo text-xl">Configurações</h2>
        <ConfigAfiliados porcentagem={estado.porcentagem} minimo={reaisEmTexto(estado.minimo_centavos)} />
      </section>

      <section className="vidro space-y-4 p-5" aria-labelledby="af-integracao">
        <h2 id="af-integracao" className="font-titulo text-xl">Integração com a Shopee</h2>
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-cinza">Credenciais</dt>
          <dd className="text-pergaminho">{credenciais ? "Presentes no servidor" : "Ausentes: coloque SHOPEE_APP_ID e SHOPEE_SECRET no servidor"}</dd>
          <dt className="text-cinza">Última conexão testada</dt>
          <dd className="text-pergaminho">{conexaoEm ? quando(conexaoEm) : "Nunca"}</dd>
        </dl>
        <TestarConexao />
        <h3 className="font-titulo text-lg">Últimas buscas de vendas</h3>
        {buscas.length === 0 ? (
          <p className="text-cinza">Nenhuma busca ainda. A busca roda todo dia às 4h.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-cinza">
                <tr><th className="py-1 pr-4 font-normal">Início</th><th className="py-1 pr-4 font-normal">Fim</th><th className="py-1 pr-4 font-normal">Conversões</th><th className="py-1 pr-4 font-normal">Itens</th><th className="py-1 font-normal">Erro</th></tr>
              </thead>
              <tbody className="text-pergaminho">
                {buscas.map((b) => (
                  <tr key={b.id} className="border-t border-bronze/20">
                    <td className="py-1 pr-4 whitespace-nowrap">{quando(b.inicio)}</td>
                    <td className="py-1 pr-4 whitespace-nowrap">{b.fim ? quando(b.fim) : "em andamento"}</td>
                    <td className="py-1 pr-4 tabular-nums">{b.conversoes ?? "—"}</td>
                    <td className="py-1 pr-4 tabular-nums">{b.itens ?? "—"}</td>
                    <td className="py-1 text-red-300">{b.erro ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="vidro space-y-4 p-5" aria-labelledby="af-lista">
        <h2 id="af-lista" className="font-titulo text-xl">Afiliados</h2>
        {resumo.length === 0 ? (
          <p className="text-cinza">Ninguém entrou no programa ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-cinza">
                <tr>
                  <th className="py-1 pr-4 font-normal">Membro</th><th className="py-1 pr-4 font-normal">Situação</th><th className="py-1 pr-4 font-normal">Entrou em</th>
                  <th className="py-1 pr-4 font-normal">Cliques</th><th className="py-1 pr-4 font-normal">Vendas</th><th className="py-1 pr-4 font-normal">A confirmar</th><th className="py-1 font-normal">Liberado</th>
                </tr>
              </thead>
              <tbody className="text-pergaminho">
                {resumo.map((r) => (
                  <tr key={r.afiliado_id} className="border-t border-bronze/20">
                    <td className="py-1 pr-4">{r.codinome ? `@${r.codinome}` : "Conta apagada"}</td>
                    <td className="py-1 pr-4">{SITUACAO[r.situacao] ?? r.situacao}</td>
                    <td className="py-1 pr-4 whitespace-nowrap">{quando(r.entrou_em)}</td>
                    <td className="py-1 pr-4 tabular-nums">{r.cliques}</td>
                    <td className="py-1 pr-4 tabular-nums">{r.vendas}</td>
                    <td className="py-1 pr-4 whitespace-nowrap tabular-nums">{formatarReais(Number(r.a_confirmar))}</td>
                    <td className="py-1 whitespace-nowrap tabular-nums">{formatarReais(Number(r.liberado))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

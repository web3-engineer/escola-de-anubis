import { BotaoAdmin, BotaoFeed } from "@/components/admin/BotaoAdmin";
import { BotaoNovaSenha } from "@/components/admin/BotaoNovaSenha";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { PedidosAcesso, type Pedido } from "@/components/admin/PedidosAcesso";
import { convidadoPor, type ConviteComCriador } from "@/lib/admin/convidados";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Membros · Admin" };

type Membro = { id: string; codinome: string | null; nome_exibicao: string; rito_etapa: string; papel: string; suspenso: boolean; voz: boolean; testemunha: boolean; nefertite: boolean; fora_do_feed: boolean; criado_em: string };

async function apagarPedidosAntigos() {
  const limite = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await criarClienteAdmin().from("recuperacao_pedidos").delete().is("resolvido_em", null).lt("criado_em", limite);
  if (error) console.error("limpar pedidos", error.code);
}

export default async function Membros() {
  const s = await exigirAdmin();
  const { data } = await s.supabase
    .from("profiles")
    .select("id, codinome, nome_exibicao, rito_etapa, papel, suspenso, voz, testemunha, nefertite, fora_do_feed, criado_em")
    .order("criado_em", { ascending: false })
    .limit(300);
  const membros = (data ?? []) as Membro[];
  const { data: convitesData } = membros.length
    ? await s.supabase.from("invites").select("usado_por, criador:profiles!invites_criado_por_fkey(codinome)").in("usado_por", membros.map((m) => m.id))
    : { data: [] };
  const convidante = convidadoPor((convitesData ?? []) as unknown as ConviteComCriador[]);

  // Pedidos não resolvidos com mais de 30 dias saem do banco (sem grant de delete: cliente admin).
  await apagarPedidosAntigos();
  const { data: pedidosData } = await s.supabase
    .from("recuperacao_pedidos")
    .select("id, codinome, contato, mensagem, criado_em")
    .is("resolvido_em", null)
    .order("criado_em", { ascending: false });
  const pedidos = (pedidosData ?? []) as Pedido[];
  return (
    <div>
      <h1 className="mb-6 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Membros</h1>
      <NavAdmin atual="/admin/membros" />
      <p className="mb-6 font-leitura text-lg text-pergaminho/95">
        Não há recuperação por e-mail. Quem esquecer a senha recupera pela frase de 6 palavras (ou pela digital, quando ativa). Quem não tem a frase deixa um pedido, que aparece abaixo. O contato do pedido não foi verificado: qualquer um pode digitar o codinome de outra pessoa. Antes de gerar uma “Nova senha”, confirme que é mesmo a pessoa (alguém que você conhece por aquele contato, ou detalhes que só ela saberia). Na dúvida, não gere. Confirmado, passe a senha provisória por esse contato; ela troca em “Minha conta”.
      </p>
      <p className="mb-6 font-leitura text-lg text-pergaminho/95">Só ADM publica no feed do Fórum. Para deixar alguém publicar, toque em “Tornar ADM” ao lado do nome. Com “Tirar do feed”, a pessoa vira ADM interno: continua com o painel, mas na Escola aparece como um membro comum, sem o Olho, e o que ela publica fica só no perfil dela e para quem a segue.</p>
      <PedidosAcesso pedidos={pedidos} membros={membros} />
      <ul className="divide-y divide-bronze/20 border-y border-bronze/20">
        {membros.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
            <code className="font-titulo tracking-[0.06em] text-ouro">{m.codinome ?? "—"}</code>
            <span className="text-pergaminho/95">{m.nome_exibicao}</span>
            <span className="text-sm text-cinza">
              {m.nefertite ? "personagem da casa · " : m.papel === "admin" ? (m.fora_do_feed && !m.voz && !m.testemunha ? "ADM interno, fora do feed · " : "ADM · ") : ""}
              {m.suspenso ? "suspenso · " : ""}
              {m.rito_etapa === "completo" ? `desde ${m.criado_em.slice(0, 10)}` : `no rito (${m.rito_etapa})`}
              {convidante.has(m.id) ? ` · convidado por ${convidante.get(m.id)}` : ""}
            </span>
            {m.codinome && !m.nefertite && (
              <span className="ml-auto flex flex-wrap items-center justify-end gap-x-5">
                {m.id !== s.user.id && (m.papel === "admin" ? !m.voz : m.rito_etapa === "completo" && !m.suspenso) && <BotaoAdmin userId={m.id} nome={m.nome_exibicao} ehAdmin={m.papel === "admin"} />}
                {m.id !== s.user.id && m.papel === "admin" && !m.voz && !m.testemunha && <BotaoFeed userId={m.id} nome={m.nome_exibicao} fora={m.fora_do_feed} />}
                <BotaoNovaSenha userId={m.id} codinome={m.codinome} />
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

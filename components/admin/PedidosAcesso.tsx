import { BotaoNovaSenha } from "@/components/admin/BotaoNovaSenha";
import { resolverPedido } from "@/lib/admin/pedidos";

/** Data do pedido no fuso da Escola (o servidor roda em UTC). */
const dataDoPedido = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

export type Pedido = { id: string; codinome: string | null; contato: string | null; mensagem: string | null; criado_em: string };

/** Pedidos de quem perdeu a frase. `membros` casa o codinome do pedido com um perfil. */
export function PedidosAcesso({ pedidos, membros }: { pedidos: Pedido[]; membros: { id: string; codinome: string | null }[] }) {
  if (pedidos.length === 0) return null;
  const porCodinome = new Map(membros.filter((m) => m.codinome).map((m) => [m.codinome as string, m.id]));
  return (
    <section id="pedidos" className="mb-8">
      <h2 className="mb-3 font-titulo text-xl tracking-[0.04em] text-ouro">Pedidos de acesso</h2>
      <p className="mb-3 text-sm text-[#e9a297]">Antes de gerar uma senha, confirme que é mesmo a pessoa (por um contato que você já conhece, ou detalhes que só ela saberia). Na dúvida, não gere.</p>
      <ul className="divide-y divide-bronze/20 border-y border-bronze/20">
        {pedidos.map((p) => {
          const userId = p.codinome ? porCodinome.get(p.codinome) : undefined;
          return (
            <li key={p.id} className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 py-3">
              {p.codinome ? (
                <code className="font-titulo tracking-[0.06em] text-ouro">{p.codinome}</code>
              ) : (
                <span className="text-cinza">sem codinome</span>
              )}
              {p.codinome && !userId && <span className="text-sm text-[#e9a297]">codinome não encontrado</span>}
              <span className="min-w-0 break-words text-pergaminho/95">{p.contato}</span>
              {p.mensagem && <span className="min-w-0 basis-full break-words whitespace-pre-line text-sm text-cinza">{p.mensagem}</span>}
              <span className="text-sm text-cinza">{dataDoPedido(p.criado_em)}</span>
              <span className="ml-auto flex items-center gap-4">
                {userId && p.codinome && <BotaoNovaSenha userId={userId} codinome={p.codinome} />}
                <form action={resolverPedido.bind(null, p.id)}>
                  <button type="submit" className="text-sm text-cinza hover:text-brasa">
                    Resolvido
                  </button>
                </form>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

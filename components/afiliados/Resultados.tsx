import type { ReactNode } from "react";
import { formatarData, formatarReais } from "@/lib/afiliados/formato";

export type EstadoExibido = "A confirmar" | "Liberada" | "Cancelada" | "Paga";

export function estadoExibido(v: { estado: string; pagamento_id: string | null }): EstadoExibido {
  if (v.estado === "cancelada") return "Cancelada";
  if (v.pagamento_id) return "Paga";
  if (v.estado === "liberada") return "Liberada";
  return "A confirmar";
}

export type VendaExibida = {
  id: string;
  compraEm: string;
  item: string;
  produtoDoLink: string | null;
  itemDoLink: boolean;
  valor: number;
  estado: string;
  pagamentoId: string | null;
};

type Props = {
  saldo: { liberado: number; aConfirmar: number };
  cliques: { produto: string; cliques: number }[];
  vendas: VendaExibida[];
  ajustes: { id: string; criadoEm: string; motivo: string; valor: number }[];
  pagamentos: { id: string; pagoEm: string; valor: number }[];
};

const COR_ESTADO: Record<EstadoExibido, string> = {
  "A confirmar": "text-pergaminho/80",
  Liberada: "text-ouro",
  Paga: "text-[#8fc79f]",
  Cancelada: "text-[#e9a297]",
};

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-titulo text-[0.95rem] tracking-[0.14em] uppercase">{titulo}</h2>
      {children}
    </section>
  );
}

const Vazio = ({ children }: { children: string }) => <p className="font-leitura text-[1.05rem] text-cinza italic">{children}</p>;

export function Resultados({ saldo, cliques, vendas, ajustes, pagamentos }: Props) {
  return (
    <div className="space-y-9">
      <dl className="vidro grid grid-cols-2 divide-x divide-bronze/40 py-4 text-center">
        <div className="px-2">
          <dt className="font-titulo text-[0.7rem] tracking-[0.14em] text-pergaminho/80 uppercase">Saldo liberado</dt>
          <dd className={`mt-1 font-titulo text-[1.35rem] ${saldo.liberado < 0 ? "text-[#e9a297]" : "text-ouro"}`}>{formatarReais(saldo.liberado)}</dd>
        </div>
        <div className="px-2">
          <dt className="font-titulo text-[0.7rem] tracking-[0.14em] text-pergaminho/80 uppercase">A confirmar</dt>
          <dd className="mt-1 font-titulo text-[1.35rem] text-pergaminho">{formatarReais(saldo.aConfirmar)}</dd>
        </div>
      </dl>

      <Secao titulo="Cliques por produto">
        {cliques.length === 0 ? (
          <Vazio>Nenhum clique ainda.</Vazio>
        ) : (
          <ul className="divide-y divide-bronze/25">
            {cliques.map((c) => (
              <li key={c.produto} className="flex items-baseline justify-between gap-4 py-2">
                <span className="min-w-0 font-leitura text-[1.05rem] text-pergaminho/95">{c.produto}</span>
                <span className="shrink-0 font-titulo text-ouro">{c.cliques}</span>
              </li>
            ))}
          </ul>
        )}
      </Secao>

      <Secao titulo="Vendas">
        {vendas.length === 0 ? (
          <Vazio>Nenhuma venda ainda.</Vazio>
        ) : (
          <ul className="divide-y divide-bronze/25">
            {vendas.map((v) => {
              const estado = estadoExibido({ estado: v.estado, pagamento_id: v.pagamentoId });
              return (
                <li key={v.id} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="font-leitura text-[1.05rem] leading-snug text-pergaminho/95">{v.item}</p>
                    <p className="text-[0.85rem] text-cinza">
                      {formatarData(v.compraEm)}
                      {!v.itemDoLink && v.produtoDoLink && ` · pelo link de ${v.produtoDoLink}`}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`font-titulo ${estado === "Cancelada" ? "text-cinza line-through" : "text-pergaminho"}`}>{formatarReais(v.valor)}</p>
                    <p className={`text-[0.8rem] ${COR_ESTADO[estado]}`}>{estado}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Secao>

      {ajustes.length > 0 && (
        <Secao titulo="Descontos e correções">
          <ul className="divide-y divide-bronze/25">
            {ajustes.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="font-leitura text-[1.05rem] leading-snug text-pergaminho/95">{a.motivo}</p>
                  <p className="text-[0.85rem] text-cinza">{formatarData(a.criadoEm)}</p>
                </div>
                <p className={`shrink-0 font-titulo ${a.valor < 0 ? "text-[#e9a297]" : "text-ouro"}`}>{formatarReais(a.valor)}</p>
              </li>
            ))}
          </ul>
        </Secao>
      )}

      <Secao titulo="Pagamentos recebidos">
        {pagamentos.length === 0 ? (
          <Vazio>Nenhum pagamento ainda.</Vazio>
        ) : (
          <ul className="divide-y divide-bronze/25">
            {pagamentos.map((p) => (
              <li key={p.id} className="flex items-baseline justify-between gap-4 py-2">
                <span className="font-leitura text-[1.05rem] text-pergaminho/95">{formatarData(p.pagoEm)}</span>
                <span className="shrink-0 font-titulo text-ouro">{formatarReais(p.valor)}</span>
              </li>
            ))}
          </ul>
        )}
      </Secao>
    </div>
  );
}

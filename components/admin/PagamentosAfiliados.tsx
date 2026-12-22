"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { marcarComoPago } from "@/lib/afiliados/admin";
import { formatarCpf, mascararCpf } from "@/lib/afiliados/cpf";
import { formatarReais } from "@/lib/afiliados/formato";
import { TIPOS_PIX } from "@/lib/afiliados/pix";

export type LinhaPagamento = {
  afiliadoId: string;
  codinome: string | null;
  nome: string | null;
  cpf: string | null;
  pixTipo: string | null;
  pixChave: string | null;
  valor: number;
  motivo: string;
  /** Quantos pagamentos já existiam quando a lista foi aberta. */
  pagamentos: number;
};

const MOTIVOS: Record<string, string> = { saida: "saiu do programa", conta_apagada: "conta apagada" };

function chaveExibida(tipo: string | null, chave: string | null): string {
  if (!chave) return "—";
  return tipo === "cpf" ? formatarCpf(chave) : chave;
}

function Linha({ l }: { l: LinhaPagamento }) {
  const router = useRouter();
  const [cpfAberto, setCpfAberto] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string>();
  const [mudou, setMudou] = useState(false);
  const nome = l.nome ?? l.codinome ?? "Sem nome";
  const valor = formatarReais(l.valor);
  const tipo = TIPOS_PIX.find((t) => t.valor === l.pixTipo)?.rotulo ?? "Pix";

  async function registrar(jaEnviado: boolean) {
    setEnviando(true);
    setErro(undefined);
    const r = await marcarComoPago(l.afiliadoId, l.valor, l.pagamentos, jaEnviado);
    setEnviando(false);
    setConfirmando(false);
    setMudou(r.mudou === true);
    if (r.erro) setErro(r.erro);
    else router.refresh();
  }

  function recarregar() {
    setMudou(false);
    setErro(undefined);
    router.refresh();
  }

  return (
    <li className="vidro space-y-3 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="font-titulo text-lg text-pergaminho">
          {nome}
          {l.codinome && l.nome && <span className="ml-2 font-leitura text-base text-cinza">@{l.codinome}</span>}
        </p>
        <p className="font-titulo text-xl text-ouro">{valor}</p>
      </div>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="text-cinza">CPF</dt>
        <dd className="flex items-center gap-3 text-pergaminho">
          <span className="tabular-nums">{l.cpf ? (cpfAberto ? formatarCpf(l.cpf) : mascararCpf(l.cpf)) : "—"}</span>
          {l.cpf && (
            <button type="button" onClick={() => setCpfAberto((v) => !v)} className="text-xs text-ouro underline-offset-4 hover:underline">
              {cpfAberto ? "esconder" : "mostrar"}
            </button>
          )}
        </dd>
        <dt className="text-cinza">Chave Pix ({tipo})</dt>
        <dd className="break-all text-pergaminho">{chaveExibida(l.pixTipo, l.pixChave)}</dd>
        {MOTIVOS[l.motivo] && (
          <>
            <dt className="text-cinza">Motivo</dt>
            <dd className="text-pergaminho">{MOTIVOS[l.motivo]}</dd>
          </>
        )}
      </dl>
      {erro && <p role="alert" className="text-sm text-red-300">{erro}</p>}
      {mudou ? (
        <div className="space-y-3 rounded-lg border border-ouro/40 p-3">
          <p className="text-pergaminho">Você já enviou o Pix de {valor}? A diferença para o saldo novo fica para o próximo pagamento.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={enviando} onClick={() => registrar(true)} className="rounded-lg bg-ouro px-4 py-2 text-sm font-semibold text-carvao disabled:opacity-60">
              {enviando ? "Registrando…" : `Já enviei ${valor}`}
            </button>
            <button type="button" disabled={enviando} onClick={recarregar} className="rounded-lg border border-bronze/50 px-4 py-2 text-sm text-pergaminho hover:border-ouro">
              Ainda não enviei
            </button>
          </div>
        </div>
      ) : confirmando ? (
        <div className="space-y-3 rounded-lg border border-ouro/40 p-3">
          <p className="text-pergaminho">Confirmar o pagamento de {valor} para {nome}?</p>
          <div className="flex gap-3">
            <button type="button" disabled={enviando} onClick={() => registrar(false)} className="rounded-lg bg-ouro px-4 py-2 text-sm font-semibold text-carvao disabled:opacity-60">
              {enviando ? "Registrando…" : "Confirmar"}
            </button>
            <button type="button" disabled={enviando} onClick={() => setConfirmando(false)} className="rounded-lg border border-bronze/50 px-4 py-2 text-sm text-pergaminho hover:border-ouro">
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirmando(true)} className="rounded-lg border border-ouro/60 px-4 py-2 text-sm text-ouro hover:bg-ouro/10">
          Marcar como pago
        </button>
      )}
    </li>
  );
}

/** Quem tem saldo para receber: por mínimo atingido, saída do programa ou conta apagada. */
export function PagamentosAfiliados({ linhas }: { linhas: LinhaPagamento[] }) {
  if (linhas.length === 0) return <p className="text-cinza">Ninguém para pagar agora.</p>;
  return <ul className="space-y-4">{linhas.map((l) => <Linha key={l.afiliadoId} l={l} />)}</ul>;
}

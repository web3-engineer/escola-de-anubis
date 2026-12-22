"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { alternarPrograma, testarConexao } from "@/lib/afiliados/admin";

const botao = "rounded-lg border border-ouro/60 px-5 py-2 font-titulo text-ouro hover:bg-ouro/10 disabled:cursor-not-allowed disabled:opacity-50";

/** Botão "Testar conexão": pede um link de teste à Shopee. */
export function TestarConexao() {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [r, setR] = useState<{ ok?: string; erro?: string }>({});
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={pendente}
        className={botao}
        onClick={() =>
          iniciar(async () => {
            setR({});
            const res = await testarConexao();
            setR(res);
            if ("ok" in res) router.refresh();
          })
        }
      >
        {pendente ? "Testando…" : "Testar conexão"}
      </button>
      {r.erro && <p role="alert" className="text-sm text-red-300">{r.erro}</p>}
      {r.ok && <p role="status" className="text-sm text-pergaminho">{r.ok}</p>}
    </div>
  );
}

/** Abrir ou fechar o programa. Abrir fica desabilitado, com a razão escrita, enquanto faltar algo. */
export function AlternarPrograma({ aberto, impedimento }: { aberto: boolean; impedimento: string | null }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  const abrir = !aberto;
  function enviar() {
    if (!abrir && !window.confirm("Fechar o programa? Ninguém novo entra e os links param de ser gerados. As vendas já feitas continuam contando.")) return;
    iniciar(async () => {
      setErro(undefined);
      const r = await alternarPrograma(abrir);
      if (r.erro) setErro(r.erro);
      else router.refresh();
    });
  }
  return (
    <div className="space-y-2">
      <button type="button" disabled={pendente || (abrir && impedimento !== null)} onClick={enviar} className={botao}>
        {pendente ? "Aguarde…" : abrir ? "Abrir o programa" : "Fechar o programa"}
      </button>
      {abrir && impedimento && <p className="text-sm text-cinza">{impedimento}</p>}
      {erro && <p role="alert" className="text-sm text-red-300">{erro}</p>}
    </div>
  );
}

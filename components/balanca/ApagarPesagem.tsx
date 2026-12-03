"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { apagarPesagem } from "@/lib/balanca/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";

/** Apaga uma pesagem de um dia anterior (a de hoje não aparece aqui e o banco também a recusa). */
export function ApagarPesagem({ id, dia }: { id: string; dia: string }) {
  const router = useRouter();
  const [erro, setErro] = useState<string>();
  const [pendente, iniciar] = useTransition();
  return (
    <span>
      <button
        type="button"
        disabled={pendente}
        onClick={() => {
          if (!window.confirm(`Apagar a pesagem de ${dia}? As linhas que você escreveu nela somem. Não dá para desfazer.`)) return;
          iniciar(async () => {
            const c = await chamarServidor(() => apagarPesagem(id));
            if (c.ok && c.valor.ok) router.refresh();
            else setErro(c.ok ? c.valor.erro : c.erro);
          });
        }}
        className="text-sm text-cinza underline-offset-4 hover:text-brasa hover:underline disabled:opacity-50"
      >
        Apagar pesagem
      </button>
      {erro && (
        <span role="alert" className="ml-3 text-sm text-brasa">
          {erro}
        </span>
      )}
    </span>
  );
}

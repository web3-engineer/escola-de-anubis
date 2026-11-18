"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { apagarTiragem } from "@/lib/ritual/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";

/** Apaga uma tiragem antiga do diário (a de menos de 24 horas não aparece aqui e o banco também a recusa). */
export function ApagarTiragem({ id }: { id: string }) {
  const router = useRouter();
  const [erro, setErro] = useState<string>();
  const [pendente, iniciar] = useTransition();
  return (
    <span>
      <button
        type="button"
        disabled={pendente}
        onClick={() => {
          if (!window.confirm("Apagar esta tiragem do diário? Isto não pode ser desfeito.")) return;
          iniciar(async () => {
            const c = await chamarServidor(() => apagarTiragem(id));
            if (c.ok && c.valor.ok) router.refresh();
            else setErro(c.ok ? c.valor.erro : c.erro);
          });
        }}
        className="text-sm text-cinza underline-offset-4 hover:text-brasa hover:underline disabled:opacity-50"
      >
        Apagar tiragem
      </button>
      {erro && (
        <span role="alert" className="ml-3 text-sm text-brasa">
          {erro}
        </span>
      )}
    </span>
  );
}

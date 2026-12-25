"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ESTANTES } from "@/lib/biblioteca/estantes";
import { darLivroAEscola } from "@/lib/livros/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";
import { Direito } from "./Direito";
import { EscolherEstante } from "./EscolherEstante";

/** Só para o admin: o livro que está na estante dele passa para a Biblioteca de todos. */
export function DarAEscola({ id, livre }: { id: string; /** Domínio público, já conferido: não pergunta de novo. */ livre: boolean }) {
  const router = useRouter();
  const [estante, setEstante] = useState<string>(ESTANTES[0].slug);
  const [direito, setDireito] = useState(livre);
  const [erro, setErro] = useState<string>();
  const [pendente, iniciar] = useTransition();
  return (
    <section className="vidro mt-6 max-w-md space-y-4 p-5">
      <h2 className="font-titulo text-[1.15rem] text-ouro">Pôr na Biblioteca da Escola</h2>
      <p className="font-leitura text-lg text-pergaminho/95">Todos os membros passam a ver, ler e ouvir este livro.</p>
      <EscolherEstante valor={estante} aoMudar={setEstante} />
      {!livre && <Direito valor={direito} aoMudar={setDireito} />}
      <button
        type="button"
        disabled={pendente || !direito}
        onClick={() => {
          setErro(undefined);
          iniciar(async () => {
            const c = await chamarServidor(() => darLivroAEscola(id, estante));
            if (c.ok && c.valor.ok) router.refresh();
            else setErro(!c.ok ? c.erro : c.valor.ok ? undefined : c.valor.erro);
          });
        }}
        className="w-full border border-ouro/70 bg-sangue/35 px-6 py-3 font-titulo text-ouro hover:bg-sangue/60 disabled:opacity-50"
      >
        {pendente ? "Um momento" : "Pôr na Biblioteca"}
      </button>
      {erro && <p role="alert" className="text-sm text-[#e9a297]">{erro}</p>}
    </section>
  );
}

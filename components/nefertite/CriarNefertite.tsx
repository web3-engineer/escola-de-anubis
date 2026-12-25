"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { criarNefertite } from "@/lib/nefertite/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";

/** Um toque e Nefertite existe. */
export function CriarNefertite() {
  const [erro, setErro] = useState<string>();
  const [criando, iniciar] = useTransition();
  return (
    <Painel className="max-w-[46rem]">
      <p className="font-leitura text-lg text-pergaminho/95">Nefertite ainda não está na Escola. Ao criar, ela ganha um perfil próprio, com o Olho ao lado do nome, e o nome fica reservado: nenhum membro pode usar.</p>
      <Botao type="button" className="mt-5" disabled={criando} onClick={() => iniciar(async () => {
        setErro(undefined);
        const r = await chamarServidor(() => criarNefertite());
        if (!r.ok || r.valor.erro) setErro(r.ok ? r.valor.erro : r.erro);
      })}>{criando ? "Criando…" : "Criar Nefertite"}</Botao>
      {erro && <p role="alert" className="mt-3 text-[#e9a297]">{erro}</p>}
    </Painel>
  );
}

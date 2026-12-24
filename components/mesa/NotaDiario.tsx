"use client";

import { useId, useState, useTransition } from "react";
import { AbrirNoCaderno } from "@/components/caderno/AbrirNoCaderno";
import { Botao } from "@/components/ui/Botao";
import { idDaCarta, LIMITE_CARTA } from "@/lib/caderno/tipos";
import { anotarTiragem } from "@/lib/ritual/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";

/** Nota de uma carta do ritual. Depois de guardada, ela mora no caderno: aqui fica o texto e a porta para continuar lá. */
export function NotaDiario({ id, notaInicial }: { id: string; notaInicial: string | null }) {
  const campo = useId();
  const [doServidor, setDoServidor] = useState(notaInicial);
  const [guardada, setGuardada] = useState(notaInicial);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string>();
  const [pendente, iniciar] = useTransition();
  // Mudou no caderno: o que está aqui acompanha.
  if (notaInicial !== doServidor) {
    setDoServidor(notaInicial);
    setGuardada(notaInicial);
  }

  if (guardada)
    return (
      <div className="border-l-2 border-ouro/50 pl-4">
        <p className="font-leitura text-lg wrap-anywhere whitespace-pre-line text-pergaminho">{guardada}</p>
        <p role="status" className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-cinza">
          <span>Guardada no seu caderno.</span>
          <AbrirNoCaderno id={idDaCarta(id)} className="w-auto! py-2 text-ouro underline-offset-4 hover:underline">Abrir no caderno</AbrirNoCaderno>
        </p>
      </div>
    );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const nota = texto.trim();
        if (!nota) return;
        setErro(undefined);
        iniciar(async () => {
          const c = await chamarServidor(() => anotarTiragem(id, nota));
          if (!c.ok) setErro(c.erro);
          else if (!c.valor.ok) setErro(c.valor.erro);
          else setGuardada(nota);
        });
      }}
      className="space-y-2"
    >
      <label htmlFor={campo} className="sr-only">Nota sobre a carta</label>
      <textarea
        id={campo}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        maxLength={LIMITE_CARTA}
        rows={4}
        placeholder="O que esta carta mexeu em você?"
        className="w-full border border-bronze/40 bg-noite/60 p-3 font-leitura text-lg text-pergaminho placeholder:text-cinza"
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <Botao type="submit" variante="sutil" disabled={pendente || !texto.trim()}>{pendente ? "Guardando…" : "Guardar no caderno"}</Botao>
        {texto.length > LIMITE_CARTA - 300 && <span className="text-xs text-cinza">{texto.length}/{LIMITE_CARTA}</span>}
        {erro && <span role="alert" className="text-sm text-[#e9a297]">{erro}</span>}
      </div>
    </form>
  );
}

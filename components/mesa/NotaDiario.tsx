"use client";

import { useId, useState, useTransition } from "react";
import { Botao } from "@/components/ui/Botao";
import { anotarTiragem } from "@/lib/ritual/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";

/** Nota de uma tiragem no diário (até 2.000 caracteres). Texto vazio limpa a nota. */
export function NotaDiario({ id, notaInicial }: { id: string; notaInicial: string | null }) {
  const campo = useId();
  const [texto, setTexto] = useState(notaInicial ?? "");
  const [aviso, setAviso] = useState<string>();
  const [pendente, iniciar] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setAviso(undefined);
        iniciar(async () => {
          const c = await chamarServidor(() => anotarTiragem(id, texto));
          setAviso(!c.ok ? c.erro : c.valor.ok ? "Guardado no diário." : c.valor.erro);
        });
      }}
      className="space-y-2"
    >
      <label htmlFor={campo} className="sr-only">
        Nota do diário
      </label>
      <textarea
        id={campo}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        maxLength={2000}
        rows={4}
        placeholder="O que esta carta mexeu em você?"
        className="w-full border border-bronze/40 bg-noite/60 p-3 font-leitura text-lg text-pergaminho placeholder:text-cinza"
      />
      <div className="flex items-center gap-4">
        <Botao type="submit" variante="sutil" disabled={pendente}>
          Guardar nota
        </Botao>
        <span className="text-xs text-cinza">{texto.length}/2000</span>
        <span role="status" className="text-sm text-ouro">
          {aviso}
        </span>
      </div>
    </form>
  );
}

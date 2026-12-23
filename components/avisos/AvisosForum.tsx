"use client";
import { useState, useTransition } from "react";
import { definirAvisosForum } from "@/lib/avisos/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";

/** Chamar o aparelho quando a tribo fala com a pessoa. No sino, os avisos aparecem de qualquer jeito. */
export function AvisosForum({ ativo: inicial }: { ativo: boolean }) {
  const [ativo, setAtivo] = useState(inicial);
  const [mensagem, setMensagem] = useState("");
  const [pendente, iniciar] = useTransition();
  function mudar(valor: boolean) {
    iniciar(async () => {
      const r = await chamarServidor(() => definirAvisosForum(valor, Intl.DateTimeFormat().resolvedOptions().timeZone));
      if (r.ok && r.valor.ok) { setAtivo(valor); setMensagem(valor ? "Avisos do Fórum ligados." : "Avisos do Fórum desligados."); }
      else setMensagem(r.ok ? (r.valor.erro ?? "Não foi possível salvar.") : r.erro);
    });
  }
  return (
    <div className="mt-5 border-t border-bronze/25 pt-5">
      <label className="flex items-start gap-3 font-leitura text-lg text-pergaminho/95">
        <input type="checkbox" checked={ativo} disabled={pendente} onChange={(e) => mudar(e.target.checked)} className="mt-1 accent-[var(--color-brasa)]" />
        <span>Fórum e mensagens</span>
      </label>
      <p className="mt-2 text-sm text-cinza">Avisa no aparelho quando alguém te escreve, comenta ou começa a te seguir. O texto da mensagem nunca aparece no aviso.</p>
      {mensagem && <p role="status" className="mt-2 text-sm text-ouro">{mensagem}</p>}
    </div>
  );
}

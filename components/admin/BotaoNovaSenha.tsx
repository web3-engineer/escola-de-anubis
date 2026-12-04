"use client";

import { useState } from "react";
import { novaSenha } from "@/lib/admin/acoes";

/** Gera a senha provisória e mostra uma vez só (não fica guardada em lugar nenhum). */
export function BotaoNovaSenha({ userId, codinome }: { userId: string; codinome: string }) {
  const [senha, setSenha] = useState<string>();
  const [erro, setErro] = useState<string>();
  const [gerando, setGerando] = useState(false);

  async function gerar() {
    if (!confirm(`Gerar uma senha nova para ${codinome}? A senha atual deixa de valer. Só gere se tiver certeza de que fala com a própria pessoa.`)) return;
    setGerando(true);
    const r = await novaSenha(userId);
    setGerando(false);
    setSenha(r.senha);
    setErro(r.erro);
  }

  if (senha)
    return (
      <span className="text-sm text-pergaminho">
        Senha nova: <code className="font-titulo tracking-[0.08em] text-ouro select-all">{senha}</code> <span className="text-cinza">(passe para a pessoa; não aparece de novo)</span>
      </span>
    );
  return (
    <span className="text-sm">
      <button type="button" onClick={gerar} disabled={gerando} className="text-cinza hover:text-brasa">
        {gerando ? "Gerando…" : "Nova senha"}
      </button>
      {erro && <span className="ml-2 text-[#e9a297]">{erro}</span>}
    </span>
  );
}

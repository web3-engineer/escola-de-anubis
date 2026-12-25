"use client";

import { useState, useTransition } from "react";
import { mudarAdmin } from "@/lib/admin/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";

/** Dá ou tira o poder de ADM de um membro. */
export function BotaoAdmin({ userId, nome, ehAdmin }: { userId: string; nome: string; ehAdmin: boolean }) {
  const [erro, setErro] = useState<string>();
  const [mudando, iniciar] = useTransition();
  const pergunta = ehAdmin
    ? `Tirar o ADM de ${nome}? A pessoa deixa de publicar no feed e de ver o Painel ADM. O que ela já publicou continua no perfil dela.`
    : `Tornar ${nome} ADM? A pessoa passa a publicar no feed e a ver todo o Painel ADM: membros, senhas, denúncias, loja e afiliados. Ela também pode tornar outras pessoas ADM.`;
  return (
    <span className="text-sm">
      <button type="button" disabled={mudando} className="py-2 text-cinza hover:text-ouro" onClick={() => {
        if (!confirm(pergunta)) return;
        iniciar(async () => {
          setErro(undefined);
          const r = await chamarServidor(() => mudarAdmin(userId, !ehAdmin));
          if (!r.ok || r.valor.erro) setErro(r.ok ? r.valor.erro : r.erro);
        });
      }}>{mudando ? "Mudando…" : ehAdmin ? "Tirar ADM" : "Tornar ADM"}</button>
      {erro && <span role="alert" className="ml-2 text-[#e9a297]">{erro}</span>}
    </span>
  );
}

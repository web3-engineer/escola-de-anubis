"use client";

import { useState, useTransition } from "react";
import { mudarAdmin, mudarFeedDoAdmin } from "@/lib/admin/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";

function BotaoMudar({ rotulo, pergunta, mudar }: { rotulo: string; pergunta: string; mudar: () => Promise<{ erro?: string }> }) {
  const [erro, setErro] = useState<string>();
  const [mudando, iniciar] = useTransition();
  return (
    <span className="text-sm">
      <button type="button" disabled={mudando} className="py-2 text-cinza hover:text-ouro" onClick={() => {
        if (!confirm(pergunta)) return;
        iniciar(async () => {
          setErro(undefined);
          const r = await chamarServidor(mudar);
          if (!r.ok || r.valor.erro) setErro(r.ok ? r.valor.erro : r.erro);
        });
      }}>{mudando ? "Mudando…" : rotulo}</button>
      {erro && <span role="alert" className="ml-2 text-[#e9a297]">{erro}</span>}
    </span>
  );
}

/** Dá ou tira o poder de ADM de um membro. */
export function BotaoAdmin({ userId, nome, ehAdmin }: { userId: string; nome: string; ehAdmin: boolean }) {
  return <BotaoMudar rotulo={ehAdmin ? "Tirar ADM" : "Tornar ADM"} mudar={() => mudarAdmin(userId, !ehAdmin)} pergunta={ehAdmin
    ? `Tirar o ADM de ${nome}? A pessoa deixa de publicar no feed e de ver o Painel ADM. O que ela já publicou continua no perfil dela.`
    : `Tornar ${nome} ADM? A pessoa passa a publicar no feed e a ver todo o Painel ADM: membros, senhas, denúncias, curadoria, a chave Pix da Escola e afiliados. Ela também pode tornar outras pessoas ADM.`} />;
}

/** O ADM continua ADM, mas o que publica fica só no perfil dele; ou volta ao feed da Escola. */
export function BotaoFeed({ userId, nome, fora }: { userId: string; nome: string; fora: boolean }) {
  return <BotaoMudar rotulo={fora ? "Pôr no feed" : "Tirar do feed"} mudar={() => mudarFeedDoAdmin(userId, !fora)} pergunta={fora
    ? `Pôr ${nome} no feed da Escola? Tudo o que a pessoa publicou, e o que publicar, passa a aparecer para toda a tribo, e o Olho volta ao perfil dela.`
    : `Tirar ${nome} do feed da Escola? A pessoa continua ADM no painel, mas na Escola aparece como um membro comum, sem o Olho. O que ela publica fica só no perfil dela e para quem a segue.`} />;
}

"use client";

import { useState } from "react";
import { Avatar } from "@/components/forum/Avatar";
import { cuidarDe } from "@/lib/live/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";
import { Folha } from "./Folha";
import type { Presente } from "./useSala";

/** Quem está na sala. Quem transmite atende os pedidos, chama gente para o palco, silencia e retira. */
export function Presentes({ live, gente, souDono, aoFechar }: { live: string; gente: Presente[]; souDono: boolean; aoFechar: () => void }) {
  const [erro, setErro] = useState("");
  const [fazendo, setFazendo] = useState("");
  const agir = async (p: Presente, oque: Parameters<typeof cuidarDe>[2]) => {
    if (oque === "retirar" && !confirm(`Retirar ${p.nome} desta live? A pessoa não consegue voltar.`)) return;
    setFazendo(p.id);
    const r = await chamarServidor(() => cuidarDe(live, p.id, oque));
    setErro((r.ok ? r.valor.erro : r.erro) ?? "");
    setFazendo("");
  };
  const grupos: [string, Presente[]][] = [
    ["Pediram para entrar", gente.filter((p) => p.palco === "pediu" && !p.dono)],
    ["Na transmissão", gente.filter((p) => p.dono || p.palco === "no_palco")],
    ["Assistindo", gente.filter((p) => !p.dono && (p.palco === "plateia" || p.palco === "convidado"))],
  ];
  const botao = (p: Presente, oque: Parameters<typeof cuidarDe>[2], rotulo: string, forte = false) => <button type="button" disabled={fazendo === p.id} onClick={() => void agir(p, oque)} className="live-ficha" data-forte={forte}>{rotulo}</button>;
  return (
    <Folha titulo="Pessoas" aoFechar={aoFechar}>
      {erro && <p role="alert" className="mt-2 text-[#ffb3a3]">{erro}</p>}
      {grupos.map(([nome, lista]) => lista.length > 0 && (nome !== "Pediram para entrar" || souDono) && (
        <section key={nome} className="mt-4">
          <h3 className="text-sm text-white/65">{nome} ({lista.length})</h3>
          <ul>
            {lista.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                <Avatar nome={p.nome} url={p.avatar} tamanho={40} />
                <span className="min-w-0 flex-1 truncate">{p.nome}</span>
                {souDono && !p.dono && (
                  <span className="flex flex-wrap gap-2">
                    {p.palco === "pediu" && <>{botao(p, "chamar", "Aceitar", true)}{botao(p, "descer", "Recusar")}</>}
                    {p.palco === "plateia" && botao(p, "chamar", "Chamar")}
                    {p.palco === "convidado" && botao(p, "descer", "Cancelar convite")}
                    {p.palco === "no_palco" && <>{!p.mudo && botao(p, "silenciar", "Silenciar")}{botao(p, "descer", "Tirar do palco")}</>}
                    {p.palco !== "pediu" && botao(p, "retirar", "Retirar")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {gente.length <= 1 && <p className="mt-5 text-white/70">Ainda não chegou ninguém. Quem segue você acabou de ser avisado.</p>}
    </Folha>
  );
}

"use client";

import { useState } from "react";
import { criarCredencial } from "@/app/rito/acoes";
import { Cartao } from "@/components/rito/Cartao";
import { paraForm, useEnvio } from "@/components/rito/useEnvio";
import { Entrada, Rotulo } from "@/components/ui/Campo";
import { MARCO } from "@/lib/rito/cena";
import { conferirCodinome, conferirSenha, normalizarCodinome } from "@/lib/rito/credencial";

/** Codinome e, depois, senha: a conta nasce aqui, para haver onde guardar com segurança o que vem em seguida. */
export function RitoCredencial() {
  const [codinome, setCodinome] = useState("");
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [passo, setPasso] = useState<"codinome" | "senha">("codinome");
  const { erro, setErro, ocupado, enviar } = useEnvio((campo) => setPasso(campo === "codinome" ? "codinome" : "senha"));

  if (passo === "codinome") {
    return (
      <Cartao
        chave="codinome"
        titulo="Escolha o seu codinome"
        ajuda="É com ele que você entra. Só você e a Escola o veem."
        acesas={MARCO.codinome}
        erro={erro}
        aoSeguir={() => {
          const e = conferirCodinome(normalizarCodinome(codinome));
          setErro(e ?? undefined);
          if (!e) setPasso("senha");
        }}
      >
        <Rotulo htmlFor="codinome">Codinome</Rotulo>
        <Entrada id="codinome" name="codinome" data-foco value={codinome} onChange={(e) => setCodinome(e.target.value)} maxLength={24} autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="ex.: hermes.3am" />
      </Cartao>
    );
  }
  return (
    <Cartao
      chave="senha"
      titulo="Agora, uma senha só sua"
      ajuda="Pelo menos 8 caracteres. Não pedimos e‑mail: no fim do rito você guarda uma frase que devolve o acesso se a esquecer."
      acesas={MARCO.senha}
      erro={erro}
      ocupado={ocupado}
      rotulo={ocupado ? "Selando…" : "Continuar"}
      aoSeguir={() => {
        const e = conferirSenha(senha, repetir);
        if (e) return setErro(e);
        enviar(() => criarCredencial({}, paraForm({ codinome, senha, repetir })));
      }}
      aoVoltar={() => {
        setErro(undefined);
        setPasso("codinome");
      }}
    >
      {/* O gerenciador de senhas do aparelho guarda o par completo. */}
      <input type="text" name="username" autoComplete="username" value={codinome} readOnly tabIndex={-1} aria-hidden className="sr-only" />
      <div className="space-y-6">
        <div>
          <Rotulo htmlFor="senha">Senha</Rotulo>
          <Entrada id="senha" name="senha" data-foco type="password" value={senha} onChange={(e) => setSenha(e.target.value)} maxLength={72} autoComplete="new-password" />
        </div>
        <div>
          <Rotulo htmlFor="repetir">Repita a senha</Rotulo>
          <Entrada id="repetir" name="repetir" type="password" value={repetir} onChange={(e) => setRepetir(e.target.value)} maxLength={72} autoComplete="new-password" />
        </div>
      </div>
    </Cartao>
  );
}

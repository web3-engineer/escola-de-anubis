"use client";

import { useState } from "react";
import { BotaoDigital } from "@/components/rito/BotaoDigital";
import { Entrando } from "@/components/rito/Chegada";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import { emailInterno, normalizarCodinome } from "@/lib/rito/credencial";
import { SESSAO_NAO_ABRIU } from "@/lib/rito/mensagens";
import { criarClienteNavegador } from "@/lib/supabase/navegador";
import { Tracos } from "@/components/rito/Tracos";

/** A senha é conferida no navegador direto com o Supabase: o limite de tentativas vale por quem tenta. */
export function FormEntrar({ aviso }: { aviso?: string }) {
  const [erro, setErro] = useState<string>();
  const [enviando, setEnviando] = useState(false);
  const [entrou, setEntrou] = useState(false);

  const naoAbriu = () => {
    setEntrou(false);
    setEnviando(false);
    setErro(SESSAO_NAO_ABRIU);
  };

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const codinome = normalizarCodinome(String(form.get("codinome") ?? ""));
    const senha = String(form.get("senha") ?? "");
    setErro(undefined);
    setEnviando(true);
    const { error } = await criarClienteNavegador().auth.signInWithPassword({ email: emailInterno(codinome), password: senha });
    if (error) {
      setEnviando(false);
      setErro(error.status === 429 ? "Muitas tentativas. Espere alguns minutos e tente de novo." : "Nome ou senha não conferem.");
      return;
    }
    setEntrou(true);
  }

  return (
    <Tracos figura="octograma" simples>
      <Painel>
        {aviso && <p className="mb-6 font-leitura text-lg text-pergaminho/95">{aviso}</p>}
        <BotaoDigital />
        <form onSubmit={entrar} className="space-y-7">
          <div>
            <Rotulo htmlFor="codinome">Nome ou codinome</Rotulo>
            <Entrada id="codinome" name="codinome" required autoComplete="username webauthn" autoCapitalize="none" spellCheck={false} />
          </div>
          <div>
            <Rotulo htmlFor="senha">Senha</Rotulo>
            <Entrada id="senha" name="senha" type="password" required autoComplete="current-password" />
          </div>
          <Erro>{erro}</Erro>
          <div className="text-center">
            <Botao type="submit" disabled={enviando}>
              {enviando ? "Abrindo…" : "Entrar"}
            </Botao>
          </div>
        </form>
        {entrou && <Entrando aoFalhar={naoAbriu} />}
      </Painel>
    </Tracos>
  );
}

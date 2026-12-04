"use client";

import { useActionState } from "react";
import { criarCredencial, type EstadoForm } from "@/app/rito/acoes";
import { Botao } from "@/components/ui/Botao";
import { Ajuda, Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import { Tracos } from "@/components/rito/Tracos";

export function FormCredencial() {
  const [estado, agir, enviando] = useActionState<EstadoForm, FormData>(criarCredencial, {});
  return (
    <Tracos figura="metatron">
      <Painel>
        <form action={agir} className="space-y-7">
          <div>
            <Rotulo htmlFor="codinome">Codinome</Rotulo>
            <Entrada id="codinome" name="codinome" required minLength={3} maxLength={24} autoComplete="username" autoCapitalize="none" spellCheck={false} defaultValue={estado.valores?.codinome} placeholder="ex.: hermes.3am" />
            <Ajuda>É com ele que você entra. Só você e a Escola o veem; nos espaços comuns aparece o nome que você escolher no próximo passo.</Ajuda>
          </div>
          <div>
            <Rotulo htmlFor="senha">Senha</Rotulo>
            <Entrada id="senha" name="senha" type="password" required minLength={8} maxLength={72} autoComplete="new-password" />
            <Ajuda>Pelo menos 8 caracteres. Não há e-mail para recuperar: no próximo passo você recebe uma frase de recuperação (6 palavras) que traz a conta de volta se esquecer a senha.</Ajuda>
          </div>
          <div>
            <Rotulo htmlFor="repetir">Repita a senha</Rotulo>
            <Entrada id="repetir" name="repetir" type="password" required minLength={8} maxLength={72} autoComplete="new-password" />
          </div>
          <Erro>{estado.erro}</Erro>
          <div className="text-center">
            <Botao type="submit" disabled={enviando}>
              {enviando ? "Selando…" : "Selar a credencial"}
            </Botao>
          </div>
        </form>
      </Painel>
    </Tracos>
  );
}

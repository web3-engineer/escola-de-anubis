"use client";

import { useState } from "react";
import { criarCredencial } from "@/app/rito/acoes";
import { PORTA, Totens } from "@/components/rito/Totens";
import { paraForm, useEnvio } from "@/components/rito/useEnvio";
import { Entrada, Rotulo } from "@/components/ui/Campo";
import { MARCO } from "@/lib/rito/cena";
import { conferirCodinome, conferirSenha, NOME_MAX, normalizarCodinome } from "@/lib/rito/credencial";
import { letras } from "@/lib/rito/mandala";

/** O segundo totem: o nome (um só: o que a tribo vê e com que se entra) e, no mesmo lugar, a senha. A conta nasce aqui, para haver onde guardar com segurança o que vem em seguida. */
export function RitoCredencial() {
  const [nome, setNome] = useState("");
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [passo, setPasso] = useState<"nome" | "senha">("nome");
  const { erro, setErro, ocupado, enviar } = useEnvio((campo) => setPasso(campo === "nome" ? "nome" : "senha"));

  if (passo === "nome") {
    return (
      <Totens
        lugar={1}
        etapa="nome"
        ordem={3}
        selados={[PORTA]}
        chega
        titulo="Como quer ser chamado na Escola?"
        ajuda="É o nome que a tribo vê, e é com ele que você entra."
        acesas={MARCO.nome}
        desenho={["nome", letras(nome, 10)]}
        erro={erro}
        aoSeguir={() => {
          const e = conferirCodinome(normalizarCodinome(nome));
          setErro(e ?? undefined);
          if (!e) setPasso("senha");
        }}
      >
        <label htmlFor="nome" className="sr-only">Seu nome aqui dentro</label>
        <Entrada id="nome" name="nome" data-foco value={nome} onChange={(e) => setNome(e.target.value)} maxLength={NOME_MAX} autoComplete="username" autoCapitalize="words" spellCheck={false} placeholder="ex.: Iara Luz" />
      </Totens>
    );
  }
  return (
    <Totens
      lugar={1}
      etapa="senha"
      ordem={4}
      selados={[PORTA]}
      topo={nome.trim()}
      titulo="Crie a sua senha"
      ajuda="Pelo menos 8 caracteres. No fim do rito você guarda uma frase que devolve o acesso se a esquecer."
      acesas={MARCO.senha}
      desenho={["senha", senha && senha === repetir ? 1 : (letras(senha, 10) + letras(repetir, 10)) * 0.45]}
      erro={erro}
      ocupado={ocupado}
      rotulo={ocupado ? "Selando…" : "Continuar"}
      aoSeguir={() => {
        const e = conferirSenha(senha, repetir);
        if (e) return setErro(e);
        enviar(() => criarCredencial({}, paraForm({ nome, senha, repetir })));
      }}
      aoVoltar={() => {
        setErro(undefined);
        setPasso("nome");
      }}
    >
      {/* O gerenciador de senhas do aparelho guarda o par completo. */}
      <input type="text" name="username" autoComplete="username" value={nome} readOnly tabIndex={-1} aria-hidden className="sr-only" />
      <div className="w-full">
        <Rotulo htmlFor="senha">Senha</Rotulo>
        <Entrada id="senha" name="senha" data-foco type="password" value={senha} onChange={(e) => setSenha(e.target.value)} maxLength={72} autoComplete="new-password" />
      </div>
      <div className="w-full">
        <Rotulo htmlFor="repetir">Repita a senha</Rotulo>
        <Entrada id="repetir" name="repetir" type="password" value={repetir} onChange={(e) => setRepetir(e.target.value)} maxLength={72} autoComplete="new-password" />
      </div>
    </Totens>
  );
}

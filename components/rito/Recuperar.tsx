"use client";

import { useState } from "react";
import { MostrarFrase } from "@/components/rito/MostrarFrase";
import { depoisDeEntrar } from "@/app/rito/acoes";
import { emailInterno } from "@/lib/rito/credencial";
import { ERRO_CONEXAO } from "@/lib/rito/mensagens";
import { pedirAjuda, recuperarComFrase } from "@/lib/rito/recuperar";
import { criarClienteNavegador } from "@/lib/supabase/navegador";
import { Botao } from "@/components/ui/Botao";
import { Ajuda, AreaTexto, Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import { Tracos } from "@/components/rito/Tracos";

type Aba = "frase" | "pedido";

type Resultado = { codinome: string; frase: string; entrou: boolean };

export function Recuperar() {
  const [aba, setAba] = useState<Aba>("frase");
  const [resultado, setResultado] = useState<Resultado>();
  const [pedidoOk, setPedidoOk] = useState(false);
  const estiloAba = (a: Aba) =>
    `flex-1 border-b px-2 py-2 font-titulo text-[0.85rem] tracking-[0.08em] transition-colors ${aba === a ? "border-ouro text-ouro" : "border-bronze/40 text-pergaminho/80 hover:text-ouro"}`;
  const concluido = resultado !== undefined || pedidoOk;
  return (
    <Tracos figura="flor" simples>
      <Painel>
        {!concluido && (
          <div role="tablist" className="mb-7 flex gap-2">
            <button type="button" role="tab" aria-selected={aba === "frase"} className={estiloAba("frase")} onClick={() => setAba("frase")}>
              Tenho a frase
            </button>
            <button type="button" role="tab" aria-selected={aba === "pedido"} className={estiloAba("pedido")} onClick={() => setAba("pedido")}>
              Não tenho a frase
            </button>
          </div>
        )}
        {pedidoOk ? (
          <p className="text-center font-leitura text-lg text-pergaminho/95">Pedido entregue. Um guardião vai falar com você pelo contato que deixou.</p>
        ) : resultado ? (
          <Concluida r={resultado} />
        ) : aba === "frase" ? <ComFrase aoRecuperar={setResultado} /> : <SemFrase aoEnviar={() => setPedidoOk(true)} />}
      </Painel>
    </Tracos>
  );
}

function Concluida({ r }: { r: Resultado }) {
  return (
    <div className="space-y-6">
      <p className="text-center font-leitura text-xl text-pergaminho/95">
        Você entra com o nome <strong className="text-ouro">{r.codinome}</strong>.
      </p>
      <p className="text-center font-leitura text-lg text-pergaminho/95 italic">
        A frase antiga deixou de valer. Esta é a nova: anote-a agora, ela só aparece desta vez.
      </p>
      {!r.entrou && <p className="text-center text-[0.95rem] text-pergaminho/95">Entre com esse nome e a nova senha.</p>}
      <MostrarFrase frase={r.frase} seguir={{ href: r.entrou ? depoisDeEntrar : "/rito/entrar" }} />
    </div>
  );
}

function ComFrase({ aoRecuperar }: { aoRecuperar: (r: Resultado) => void }) {
  const [erro, setErro] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    // A senha fica só aqui, até entrar no navegador: o servidor não abre sessão (re-renderizaria a página e a frase nova se perderia).
    let senha: string | undefined = String(form.get("senha") ?? "");
    setErro(undefined);
    setEnviando(true);
    let r: Awaited<ReturnType<typeof recuperarComFrase>>;
    try {
      r = await recuperarComFrase({}, form);
    } catch {
      setEnviando(false);
      setErro(ERRO_CONEXAO);
      return;
    }
    if (!r.frase || !r.codinome) {
      setEnviando(false);
      setErro(r.erro ?? "Não consegui conferir agora. Tente de novo em instantes.");
      return;
    }
    // As outras sessões o servidor já encerrou (scope "global"); esta é uma sessão nova.
    let entrou = false;
    try {
      const { error } = await criarClienteNavegador().auth.signInWithPassword({ email: emailInterno(r.codinome), password: senha });
      entrou = !error;
    } catch {
      // A frase nova precisa aparecer mesmo assim; a pessoa entra à mão em seguida.
    }
    senha = undefined;
    aoRecuperar({ codinome: r.codinome, frase: r.frase, entrou });
  }

  return (
    <form onSubmit={enviar} className="space-y-7">
      <div>
        <Rotulo htmlFor="frase">Sua frase de seis palavras</Rotulo>
        <AreaTexto id="frase" name="frase" required autoComplete="off" autoCapitalize="none" spellCheck={false} />
        <Ajuda>Pode colar como anotou: maiúsculas, acentos, números, pontuação e espaços a mais não atrapalham.</Ajuda>
      </div>
      <div>
        <Rotulo htmlFor="senha">Senha nova</Rotulo>
        <Entrada id="senha" name="senha" type="password" required minLength={8} maxLength={72} autoComplete="new-password" />
        <Ajuda>Pelo menos 8 caracteres.</Ajuda>
      </div>
      <div>
        <Rotulo htmlFor="repetir">Repita a senha nova</Rotulo>
        <Entrada id="repetir" name="repetir" type="password" required minLength={8} maxLength={72} autoComplete="new-password" />
      </div>
      <Erro>{erro}</Erro>
      <div className="text-center">
        <Botao type="submit" disabled={enviando}>
          {enviando ? "Conferindo…" : "Reabrir a porta"}
        </Botao>
      </div>
    </form>
  );
}

function SemFrase({ aoEnviar }: { aoEnviar: () => void }) {
  const [erro, setErro] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setErro(undefined);
    setEnviando(true);
    let r: Awaited<ReturnType<typeof pedirAjuda>>;
    try {
      r = await pedirAjuda({}, form);
    } catch {
      r = { erro: ERRO_CONEXAO };
    }
    setEnviando(false);
    if (r.ok) aoEnviar();
    else setErro(r.erro ?? "Não consegui entregar o pedido agora. Tente de novo.");
  }

  return (
    <form onSubmit={enviar} className="space-y-7">
      <p className="font-leitura text-lg text-pergaminho/95 italic">Sem a frase, só um guardião da Escola pode ajudar. Diga como ele pode te encontrar.</p>
      <div>
        <Rotulo htmlFor="codinome">Seu nome de entrada, se lembrar</Rotulo>
        <Entrada id="codinome" name="codinome" required={false} maxLength={24} autoComplete="off" autoCapitalize="none" spellCheck={false} />
      </div>
      <div>
        <Rotulo htmlFor="contato">Como falar com você</Rotulo>
        <Entrada id="contato" name="contato" required maxLength={120} autoComplete="off" />
        <Ajuda>Um e-mail, @ de rede social ou telefone. Só o guardião lê, e some quando o pedido for resolvido.</Ajuda>
      </div>
      <div>
        <Rotulo htmlFor="mensagem">Algo que ajude a te reconhecer</Rotulo>
        <AreaTexto id="mensagem" name="mensagem" required={false} maxLength={500} />
      </div>
      <Erro>{erro}</Erro>
      <div className="text-center">
        <Botao type="submit" disabled={enviando}>
          {enviando ? "Enviando…" : "Pedir ajuda"}
        </Botao>
      </div>
    </form>
  );
}

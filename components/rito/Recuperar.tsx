"use client";

import { useActionState, useState } from "react";
import { MostrarFrase } from "@/components/rito/MostrarFrase";
import { pedirAjuda, recuperarComFrase, type EstadoRecuperar } from "@/lib/rito/recuperar";
import { Botao } from "@/components/ui/Botao";
import { Ajuda, AreaTexto, Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";

type Aba = "frase" | "pedido";

export function Recuperar() {
  const [aba, setAba] = useState<Aba>("frase");
  const estiloAba = (a: Aba) =>
    `flex-1 border-b px-2 py-2 font-titulo text-[0.85rem] tracking-[0.08em] transition-colors ${aba === a ? "border-ouro text-ouro" : "border-bronze/40 text-pergaminho/80 hover:text-ouro"}`;
  return (
    <Painel>
      <div role="tablist" className="mb-7 flex gap-2">
        <button type="button" role="tab" aria-selected={aba === "frase"} className={estiloAba("frase")} onClick={() => setAba("frase")}>
          Tenho a frase
        </button>
        <button type="button" role="tab" aria-selected={aba === "pedido"} className={estiloAba("pedido")} onClick={() => setAba("pedido")}>
          Não tenho a frase
        </button>
      </div>
      {aba === "frase" ? <ComFrase /> : <SemFrase />}
    </Painel>
  );
}

function ComFrase() {
  const [estado, agir, enviando] = useActionState<EstadoRecuperar, FormData>(recuperarComFrase, {});
  if (estado.frase && estado.destino) {
    return (
      <div className="space-y-6">
        <p className="text-center font-leitura text-xl text-pergaminho/95">
          Seu codinome é <strong className="text-ouro">{estado.codinome}</strong>.
        </p>
        <p className="text-center font-leitura text-lg text-pergaminho/95 italic">
          A frase antiga deixou de valer. Esta é a nova: anote-a agora, ela só aparece desta vez.
        </p>
        <MostrarFrase frase={estado.frase} seguir={{ href: estado.destino }} />
      </div>
    );
  }
  return (
    <form action={agir} className="space-y-7">
      <div>
        <Rotulo htmlFor="frase">Sua frase de seis palavras</Rotulo>
        <AreaTexto id="frase" name="frase" required autoComplete="off" autoCapitalize="none" spellCheck={false} />
        <Ajuda>Pode colar como anotou: maiúsculas, acentos e espaços a mais não atrapalham.</Ajuda>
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
      <Erro>{estado.erro}</Erro>
      <div className="text-center">
        <Botao type="submit" disabled={enviando}>
          {enviando ? "Conferindo…" : "Reabrir a porta"}
        </Botao>
      </div>
    </form>
  );
}

function SemFrase() {
  const [estado, agir, enviando] = useActionState<EstadoRecuperar, FormData>(pedirAjuda, {});
  if (estado.ok) {
    return <p className="text-center font-leitura text-lg text-pergaminho/95">Pedido entregue. Um guardião vai falar com você pelo contato que deixou.</p>;
  }
  return (
    <form action={agir} className="space-y-7">
      <p className="font-leitura text-lg text-pergaminho/95 italic">Sem a frase, só um guardião da Escola pode ajudar. Diga como ele pode te encontrar.</p>
      <div>
        <Rotulo htmlFor="codinome">Seu codinome, se lembrar</Rotulo>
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
      <Erro>{estado.erro}</Erro>
      <div className="text-center">
        <Botao type="submit" disabled={enviando}>
          {enviando ? "Enviando…" : "Pedir ajuda"}
        </Botao>
      </div>
    </form>
  );
}

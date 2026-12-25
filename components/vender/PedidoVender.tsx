"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { Ajuda, AreaTexto, Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { pedirParaVender } from "@/lib/vender/acoes";
import { formatarCnpj } from "@/lib/vender/cnpj";
import type { Cadastro } from "@/lib/vender/tipos";

/** O pedido para vender; com `cadastro`, muda o que já existe. */
export function PedidoVender({ cadastro, nomeInicial }: { cadastro?: Cadastro; nomeInicial: string }) {
  const [estado, enviar, enviando] = useActionState(pedirParaVender, {});
  const v = estado.valores;
  const [tipo, setTipo] = useState<string>(v?.tipo ?? cadastro?.tipo ?? "pessoa");
  return (
    // Enviado por aqui, e não só por `action`, porque o React limpa o formulário depois da ação e um erro desmarcaria "Empresa".
    <form action={enviar} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => enviar(f)); }} className="space-y-7">
      {!cadastro && <input type="hidden" name="novo" value="1" />}
      <fieldset>
        <legend className="mb-3 font-leitura text-lg text-pergaminho/95">Você vende como</legend>
        <div className="grid grid-cols-2 gap-3">
          {([["pessoa", "Pessoa"], ["empresa", "Empresa"]] as const).map(([valor, nome]) => (
            <label key={valor} className="flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-bronze/50 px-3 font-titulo text-pergaminho has-checked:border-ouro has-checked:text-ouro has-focus-visible:outline-2 has-focus-visible:outline-ouro">
              <input type="radio" name="tipo" value={valor} checked={tipo === valor} onChange={() => setTipo(valor)} className="accent-[var(--color-ouro)]" />{nome}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <Rotulo htmlFor="nome">{tipo === "empresa" ? "Nome da empresa ou da marca" : "Nome que aparece nos seus produtos"}</Rotulo>
        <Entrada id="nome" name="nome" required minLength={2} maxLength={60} defaultValue={v?.nome ?? cadastro?.nome ?? nomeInicial} />
      </div>
      {tipo === "empresa" && (
        <div>
          <Rotulo htmlFor="cnpj">CNPJ</Rotulo>
          <Entrada id="cnpj" name="cnpj" required maxLength={20} autoComplete="off" defaultValue={v?.cnpj ?? (cadastro?.cnpj ? formatarCnpj(cadastro.cnpj) : "")} placeholder="00.000.000/0000-00" />
          <Ajuda>Aparece junto dos seus produtos, para quem compra saber de quem compra.</Ajuda>
        </div>
      )}
      {!cadastro && (
        <div>
          <Rotulo htmlFor="texto">O que você quer vender?</Rotulo>
          <AreaTexto id="texto" name="texto" required minLength={10} maxLength={2000} rows={5} defaultValue={v?.texto} placeholder="Conte o que é, quem faz e como chega até quem compra." />
          <Ajuda>É a sua primeira mensagem para a curadoria. Os ADMs da Escola leem a conversa, e mais ninguém.</Ajuda>
        </div>
      )}
      <Erro>{estado.erro}</Erro>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Botao type="submit" disabled={enviando}>{enviando ? "Enviando…" : cadastro ? "Salvar cadastro" : "Conversar com a curadoria"}</Botao>
        {cadastro && <Link href="/recomendacoes/vender" className="py-2 text-cinza hover:text-pergaminho">Cancelar</Link>}
      </div>
    </form>
  );
}

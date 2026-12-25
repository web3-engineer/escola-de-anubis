"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { barrarProduto } from "@/lib/loja/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";
import { decidirCuradoria } from "@/lib/vender/acoes";
import type { EstadoVendedor } from "@/lib/vender/tipos";

function useDecidir() {
  const router = useRouter();
  const [erro, setErro] = useState<string>();
  const [indo, iniciar] = useTransition();
  const fazer = (pergunta: string, f: () => Promise<{ erro?: string }>) => {
    if (!confirm(pergunta)) return;
    setErro(undefined);
    iniciar(async () => {
      const r = await chamarServidor(f);
      if (!r.ok || r.valor.erro) return setErro(r.ok ? r.valor.erro : r.erro);
      router.refresh();
    });
  };
  return { erro, indo, fazer };
}

/** Aceitar, recusar, tirar da venda ou reabrir a conversa. */
export function DecidirCuradoria({ vendedor, nome, estado }: { vendedor: string; nome: string; estado: EstadoVendedor }) {
  const { erro, indo, fazer } = useDecidir();
  const aceitar = () => fazer(`Aceitar ${nome}? A pessoa passa a pôr produtos em Recomendações, sem outra revisão.`, () => decidirCuradoria(vendedor, "aceito"));
  const recusar = () => fazer(estado === "aceito" ? `Tirar ${nome} da venda? Os produtos saem de Recomendações agora, e a conversa é encerrada.` : `Recusar ${nome}? A pessoa recebe um aviso, e a conversa é encerrada.`, () => decidirCuradoria(vendedor, "recusado"));
  return (
    <div className="space-y-2">
      <div className="flex gap-2.5">
        {estado !== "aceito" && <button type="button" disabled={indo} onClick={aceitar} className="h-11 flex-1 rounded-lg bg-ouro px-4 font-titulo text-[0.95rem] text-noite hover:brightness-110 disabled:opacity-50">Aceitar</button>}
        {estado === "recusado"
          ? <button type="button" disabled={indo} onClick={() => fazer(`Reabrir a conversa com ${nome}?`, () => decidirCuradoria(vendedor, "conversa"))} className="h-11 flex-1 rounded-lg border border-bronze/50 px-4 font-titulo text-[0.95rem] text-pergaminho hover:border-ouro disabled:opacity-50">Reabrir conversa</button>
          : <button type="button" disabled={indo} onClick={recusar} className="h-11 flex-1 rounded-lg border border-bronze/50 px-4 font-titulo text-[0.95rem] text-pergaminho hover:border-ouro disabled:opacity-50">{estado === "aceito" ? "Tirar da venda" : "Recusar"}</button>}
      </div>
      {erro && <p role="alert" className="text-sm text-[#e9a297]">{erro}</p>}
    </div>
  );
}

export function BotaoBarrar({ id, nome, barrado }: { id: string; nome: string; barrado: boolean }) {
  const { erro, indo, fazer } = useDecidir();
  return (
    <span className="shrink-0 text-right text-sm">
      <button type="button" disabled={indo} onClick={() => fazer(barrado ? `Devolver "${nome}" à vitrine?` : `Tirar "${nome}" do ar? Quem vende não consegue pôr de volta.`, () => barrarProduto(id, !barrado))} className="py-2 text-cinza hover:text-ouro">{barrado ? "Devolver à vitrine" : "Tirar do ar"}</button>
      {erro && <span role="alert" className="block text-[#e9a297]">{erro}</span>}
    </span>
  );
}

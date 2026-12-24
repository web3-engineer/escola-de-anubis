"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { chamarServidor } from "@/lib/ritual/chamar";
import { pedirRascunho } from "@/lib/testemunha/acoes";

/** Pede um rascunho agora e acompanha até ele chegar. */
export function PedirRascunho({ escrevendo, falhou, temAberto }: { escrevendo: boolean; falhou: boolean; temAberto: boolean }) {
  const router = useRouter();
  const [erro, setErro] = useState<string>();
  const [indo, iniciar] = useTransition();
  useEffect(() => {
    if (!escrevendo) return;
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [escrevendo, router]);
  if (escrevendo) return <p role="status" className="border-l-2 border-ouro py-1 pl-4 font-leitura text-lg text-pergaminho">Lendo as notícias e escrevendo. Leva alguns minutos; pode sair desta página que o rascunho espera aqui.</p>;
  return (
    <div>
      {falhou && !erro && <p role="status" className="mb-3 font-leitura text-lg text-pergaminho/95">O último rascunho não saiu: a busca falhou ou não achou notícia confiável. Você pode pedir outro.</p>}
      {!temAberto && !falhou && <p className="mb-3 font-leitura text-lg text-pergaminho/95">Nenhum rascunho esperando.</p>}
      <Botao type="button" variante="sutil" disabled={indo} onClick={() => iniciar(async () => { const r = await chamarServidor(pedirRascunho); setErro(r.ok ? r.valor.erro : "Sem conexão. Tente de novo."); })}>{indo ? "Começando…" : temAberto ? "Escrever outro rascunho" : "Escrever um rascunho agora"}</Botao>
      <Erro>{erro}</Erro>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import { chamarServidor } from "@/lib/ritual/chamar";
import { serTestemunha } from "@/lib/testemunha/acoes";

export function SerTestemunha({ euSou, souAnubis }: { euSou: string; souAnubis: boolean }) {
  const [erro, setErro] = useState<string>();
  const [indo, iniciar] = useTransition();
  return (
    <Painel className="max-w-[34rem]">
      <h2 className="font-titulo text-xl text-ouro">Qual conta é A Testemunha</h2>
      {souAnubis ? <p className="mt-2 font-leitura text-lg text-pergaminho/95">Você entrou com a conta Anúbis, que tem a própria voz. Entre com outra conta de admin para ligar A Testemunha.</p> : (
        <>
          <p className="mt-2 font-leitura text-lg text-pergaminho/95">Você entrou como <strong>{euSou}</strong>. Esta conta passa a se chamar A Testemunha para toda a tribo, e o que ela publicar sai no feed principal.</p>
          <Erro>{erro}</Erro>
          <Botao type="button" variante="sutil" className="mt-4" disabled={indo} onClick={() => iniciar(async () => { const r = await chamarServidor(serTestemunha); setErro(r.ok ? r.valor.erro : "Sem conexão. Tente de novo."); })}>{indo ? "Ligando…" : "Usar esta conta"}</Botao>
        </>
      )}
    </Painel>
  );
}

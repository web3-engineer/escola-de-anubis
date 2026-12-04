"use client";

import { useCallback, useEffect, useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { foiCancelamento, useDigitalDisponivel } from "@/lib/rito/digital";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

type Digital = { id: string; friendly_name?: string; created_at: string };

/** Minha conta: digitais (passkeys) deste membro. Não renderiza nada onde não há suporte. */
export function Digitais() {
  const disponivel = useDigitalDisponivel();
  const [lista, setLista] = useState<Digital[]>([]);
  const [erro, setErro] = useState<string>();
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    const { data } = await criarClienteNavegador().auth.passkey.list();
    setLista(data ?? []);
  }, []);

  useEffect(() => {
    if (!disponivel) return;
    let vivo = true;
    criarClienteNavegador().auth.passkey.list().then(({ data }) => {
      if (vivo) setLista(data ?? []);
    });
    return () => {
      vivo = false;
    };
  }, [disponivel]);

  if (!disponivel) return null;

  async function ativar() {
    setErro(undefined);
    setOcupado(true);
    try {
      const { error } = await criarClienteNavegador().auth.registerPasskey();
      if (error) {
        if (!foiCancelamento(error)) setErro("Não consegui ativar a digital neste aparelho.");
      } else {
        await carregar();
      }
    } catch (e) {
      if (!foiCancelamento(e)) setErro("Não consegui ativar a digital neste aparelho.");
    }
    setOcupado(false);
  }

  async function remover(id: string) {
    setErro(undefined);
    setOcupado(true);
    const { error } = await criarClienteNavegador().auth.passkey.delete({ passkeyId: id });
    if (error) setErro("Não consegui remover a digital.");
    else await carregar();
    setOcupado(false);
  }

  return (
    <div className="space-y-5">
      {lista.length === 0 ? (
        <p className="text-cinza">Nenhuma digital ativada.</p>
      ) : (
        <ul className="space-y-3">
          {lista.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-4 text-pergaminho/95">
              <span>{d.friendly_name || `Digital de ${new Date(d.created_at).toLocaleDateString("pt-BR")}`}</span>
              <Botao type="button" variante="sutil" disabled={ocupado} onClick={() => remover(d.id)}>
                Remover
              </Botao>
            </li>
          ))}
        </ul>
      )}
      <Erro>{erro}</Erro>
      <Botao type="button" variante="sutil" disabled={ocupado} onClick={ativar}>
        Ativar neste aparelho
      </Botao>
    </div>
  );
}

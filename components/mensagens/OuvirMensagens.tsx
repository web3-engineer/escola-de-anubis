"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { repassar } from "@/lib/mensagens/aoVivo";
import type { Mensagem } from "@/lib/mensagens/tipos";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

/** Uma escuta só para o app inteiro: repassa a mensagem à conversa aberta ou acende a bolinha. O banco só entrega o que é da pessoa. */
export function OuvirMensagens({ dono }: { dono: string }) {
  const router = useRouter();
  const caminho = usePathname();
  const atual = useRef(caminho);
  useEffect(() => { atual.current = caminho; }, [caminho]);
  useEffect(() => {
    const sb = criarClienteNavegador();
    let canal: ReturnType<typeof sb.channel> | null = null;
    let vivo = true;
    let espera: ReturnType<typeof setTimeout> | undefined;
    // Várias seguidas viram uma atualização só.
    const atualizar = () => { clearTimeout(espera); espera = setTimeout(() => router.refresh(), 700); };
    void sb.auth.getSession().then(async ({ data }) => {
      if (!vivo || !data.session) return;
      await sb.realtime.setAuth(data.session.access_token);
      if (!vivo) return;
      canal = sb
        .channel(`mensagens-${dono}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "mensagens" }, (e) => {
          const mensagem = e.new as Mensagem;
          repassar({ tipo: "chegou", mensagem });
          // A conversa aberta cuida de si (marca como vista e depois atualiza).
          if (mensagem.autor !== dono && atual.current !== `/mensagens/${mensagem.conversa_id}`) atualizar();
        })
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "mensagens" }, (e) => {
          const id = (e.old as { id?: string }).id;
          if (id) repassar({ tipo: "desfeita", id });
        })
        .subscribe();
    });
    return () => {
      vivo = false;
      clearTimeout(espera);
      if (canal) void sb.removeChannel(canal);
    };
  }, [dono, router]);
  return null;
}

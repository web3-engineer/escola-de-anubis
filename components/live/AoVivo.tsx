"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Avatar } from "@/components/forum/Avatar";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

export function AvatarAoVivo({ nome, url, tamanho }: { nome: string; url: string | null; tamanho: number }) {
  return <span className="ao-vivo"><Avatar nome={nome} url={url} tamanho={tamanho} anel /><b>Ao vivo</b></span>;
}

/** Quando uma live começa ou termina, a página se atualiza sozinha (Realtime, filtrado pelo RLS). */
export function OuvirLives({ noAr, dono }: { /** As lives que a tela já mostra. */ noAr: string[]; /** Só as desta pessoa. */ dono?: string }) {
  const router = useRouter();
  const vendo = useRef(noAr);
  useEffect(() => { vendo.current = noAr; }, [noAr]);
  useEffect(() => {
    const sb = criarClienteNavegador();
    let canal: ReturnType<typeof sb.channel> | null = null, ativo = true, espera: ReturnType<typeof setTimeout> | undefined;
    sb.auth.getSession().then(({ data }) => {
      if (!ativo || !data.session) return;
      sb.realtime.setAuth(data.session.access_token);
      canal = sb.channel("lives-no-ar").on("postgres_changes", { event: "UPDATE", schema: "public", table: "lives", ...(dono ? { filter: `dono=eq.${dono}` } : {}) }, (e: { new: { id?: string; estado?: string } }) => {
        if ((e.new.estado === "ao_vivo") === vendo.current.includes(e.new.id ?? "")) return;
        clearTimeout(espera);
        espera = setTimeout(() => router.refresh(), 800);
      }).subscribe();
    });
    return () => { ativo = false; clearTimeout(espera); if (canal) void sb.removeChannel(canal); };
  }, [router, dono]);
  return null;
}

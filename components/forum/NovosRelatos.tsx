"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Interesse } from "@/lib/forum/interesses";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

/** Avisa quando chegam publicações novas (Supabase Realtime, filtrado pelo RLS); não reordena o feed sozinho. */
export function NovosRelatos({ espaco, autores, tema }: { espaco: string; tema?: Interesse; /** Só as destas pessoas. */ autores?: string[] }) {
  const router = useRouter();
  const [novos, setNovos] = useState(0);
  const so = autores?.join(",");
  useEffect(() => {
    const sb = criarClienteNavegador();
    let canal: ReturnType<typeof sb.channel> | null = null;
    let ativo = true;
    // O RLS filtra os eventos pelo usuário: o canal precisa do token da sessão antes de assinar, senão entra como anônimo.
    sb.auth.getSession().then(({ data }) => {
      if (!ativo || !data.session) return;
      sb.realtime.setAuth(data.session.access_token);
      canal = sb
        .channel(`posts-${espaco}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts", filter: so ? `autor=in.(${so})` : `espaco=eq.${espaco}` }, (e: { new: { autor?: string; espaco?: string; temas?: string[] } }) => { if (e.new.autor !== data.session!.user.id && e.new.espaco === espaco && (!tema || e.new.temas?.includes(tema))) setNovos((n) => n + 1); })
        .subscribe();
    });
    return () => {
      ativo = false;
      if (canal) sb.removeChannel(canal);
    };
  }, [espaco, so, tema]);
  if (!novos) return null;
  return (
    <button
      type="button"
      onClick={() => {
        setNovos(0);
        router.refresh();
      }}
      className="sticky top-[calc(5.25rem+env(safe-area-inset-top))] z-20 mx-auto mb-4 block rounded-full border border-ouro/60 bg-noite/90 px-5 py-2 font-titulo text-sm text-ouro backdrop-blur md:top-3"
    >
      {novos === 1 ? "1 publicação nova" : `${novos} publicações novas`}
    </button>
  );
}

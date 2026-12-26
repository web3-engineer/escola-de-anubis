"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

/** O servidor de tempo real só entrega publicações que o RLS permite ler. */
export function OuvirTurma() {
  const router = useRouter();
  useEffect(() => {
    const sb = criarClienteNavegador();
    let canal: ReturnType<typeof sb.channel> | null = null, ativo = true, espera: ReturnType<typeof setTimeout> | undefined;
    sb.auth.getSession().then(({ data }) => {
      if (!ativo || !data.session) return;
      sb.realtime.setAuth(data.session.access_token);
      const atualizar = () => { clearTimeout(espera); espera = setTimeout(() => router.refresh(), 500); };
      canal = sb.channel("publicacoes-da-turma")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "salas_aula_posts" }, atualizar)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "salas_aula_respostas" }, atualizar)
        .subscribe();
    });
    return () => { ativo = false; clearTimeout(espera); if (canal) void sb.removeChannel(canal); };
  }, [router]);
  return null;
}

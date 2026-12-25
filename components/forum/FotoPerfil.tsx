"use client";

import { useState } from "react";
import { Erro } from "@/components/ui/Campo";
import { reencodarSemExif } from "@/lib/forum/imagem";
import { criarClienteNavegador } from "@/lib/supabase/navegador";
import { Avatar } from "./Avatar";

/** A foto redonda do perfil, no campo `avatar`: "" mantém, "remover" tira, ou o caminho da que acabou de subir na pasta de quem está usando o app. */
export function FotoPerfil({ pasta, nome, atual, subindo, aoSubir }: { pasta: string; nome: string; atual: string | null; subindo: boolean; aoSubir: (s: boolean) => void }) {
  const [foto, setFoto] = useState<{ valor: string; previa: string | null }>({ valor: "", previa: atual });
  const [erro, setErro] = useState<string>();

  async function trocar(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro(undefined);
    aoSubir(true);
    try {
      const blob = await reencodarSemExif(arquivo, 640);
      const sb = criarClienteNavegador();
      const caminho = `${pasta}/avatar-${crypto.randomUUID()}.jpg`;
      const { error } = await sb.storage.from("fotos").upload(caminho, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      // A que subiu antes, nesta mesma edição, não vai ser usada.
      if (foto.valor && foto.valor !== "remover") void sb.storage.from("fotos").remove([foto.valor]);
      setFoto({ valor: caminho, previa: URL.createObjectURL(blob) });
    } catch {
      setErro("A foto não subiu. Tente outra.");
    }
    aoSubir(false);
  }

  return (
    <div className="flex items-center gap-5">
      <input type="hidden" name="avatar" value={foto.valor} />
      <Avatar nome={nome || "?"} url={foto.previa} tamanho={92} anel />
      <div className="space-y-1">
        <input id="foto-perfil" type="file" accept="image/*" disabled={subindo} onChange={(e) => { void trocar(e.target.files?.[0]); e.target.value = ""; }} className="peer sr-only" />
        <label htmlFor="foto-perfil" className="inline-block cursor-pointer py-2 font-titulo text-ouro underline-offset-4 peer-focus-visible:outline hover:underline">{subindo ? "Preparando…" : foto.previa ? "Trocar a foto" : "Pôr uma foto"}</label>
        {foto.previa && <button type="button" onClick={() => setFoto({ valor: "remover", previa: null })} className="block py-1 text-sm text-cinza hover:text-brasa">Tirar a foto</button>}
        <Erro>{erro}</Erro>
      </div>
    </div>
  );
}

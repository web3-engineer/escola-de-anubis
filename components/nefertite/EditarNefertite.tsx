"use client";

import { useActionState, useState } from "react";
import { FotoPerfil } from "@/components/forum/FotoPerfil";
import { Botao } from "@/components/ui/Botao";
import { AreaTexto, Ajuda, Erro, Rotulo } from "@/components/ui/Campo";
import { MAX_BIO } from "@/lib/forum/interesses";
import { salvarNefertite, type EstadoNefertite } from "@/lib/nefertite/acoes";

/** A foto e a bio dela, como a tribo vê. `pasta`: a do ADM, de onde a foto passa para a dela. */
export function EditarNefertite({ pasta, avatar, bio }: { pasta: string; avatar: string | null; bio: string }) {
  const [estado, agir, salvando] = useActionState<EstadoNefertite, FormData>(salvarNefertite, {});
  const [texto, setTexto] = useState(bio);
  const [subindo, setSubindo] = useState(false);
  return (
    <form action={agir} className="space-y-6">
      {/* Depois de salvar, a foto recomeça do que ficou guardado. */}
      <FotoPerfil key={estado.salvoEm ?? 0} pasta={pasta} nome="Nefertite" atual={avatar} subindo={subindo} aoSubir={setSubindo} />
      <div>
        <Rotulo htmlFor="bio">Sobre Nefertite</Rotulo>
        <AreaTexto id="bio" name="bio" maxLength={MAX_BIO} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Quem ela é e o que traz à tribo." className="min-h-24! rounded-lg" />
        <Ajuda>{texto.length} de {MAX_BIO} letras</Ajuda>
      </div>
      <Erro>{estado.erro}</Erro>
      <div className="flex flex-wrap items-center gap-4">
        <Botao type="submit" disabled={salvando || subindo}>{salvando ? "Salvando…" : "Salvar"}</Botao>
        <span role="status" className="text-cinza">{estado.salvoEm && !salvando ? "Salvo." : ""}</span>
      </div>
    </form>
  );
}

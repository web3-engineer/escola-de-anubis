"use client";

import { useActionState, useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { AreaTexto, Ajuda, Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { salvarPerfil, type EstadoPerfil } from "@/lib/forum/acoes";
import { EditarLinks } from "@/components/perfil/EditarLinks";
import type { LinkPerfil } from "@/lib/forum/links";
import { reencodarSemExif } from "@/lib/forum/imagem";
import { INTERESSES, MAX_BIO, MAX_INTERESSES } from "@/lib/forum/interesses";
import type { Autor } from "@/lib/forum/tipos";
import { criarClienteNavegador } from "@/lib/supabase/navegador";
import { Avatar } from "./Avatar";

/** Como a tribo vê a pessoa: foto, nome, bio e os assuntos que ela ama. */
export function EditarPerfil({ eu, bio, interesses, links }: { eu: Autor; bio: string; interesses: string[]; links: LinkPerfil[] }) {
  const [estado, agir, salvando] = useActionState<EstadoPerfil, FormData>(salvarPerfil, {});
  const [nome, setNome] = useState(eu.nome_exibicao);
  const [texto, setTexto] = useState(bio);
  const [meus, setMeus] = useState(interesses);
  const [foto, setFoto] = useState<{ valor: string; previa: string | null }>({ valor: "", previa: eu.avatar_url });
  const [subindo, setSubindo] = useState(false);
  const [erroFoto, setErroFoto] = useState<string>();

  async function trocar(arquivo: File | undefined) {
    if (!arquivo) return;
    setErroFoto(undefined);
    setSubindo(true);
    try {
      const blob = await reencodarSemExif(arquivo, 640);
      const sb = criarClienteNavegador();
      const caminho = `${eu.id}/avatar-${crypto.randomUUID()}.jpg`;
      const { error } = await sb.storage.from("fotos").upload(caminho, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      // A que subiu antes, nesta mesma edição, não vai ser usada.
      if (foto.valor && foto.valor !== "remover") void sb.storage.from("fotos").remove([foto.valor]);
      setFoto({ valor: caminho, previa: URL.createObjectURL(blob) });
    } catch {
      setErroFoto("A foto não subiu. Tente outra.");
    }
    setSubindo(false);
  }
  const cheio = meus.length >= MAX_INTERESSES;

  return (
    <form action={agir} className="space-y-8">
      <input type="hidden" name="avatar" value={foto.valor} />
      <div className="flex items-center gap-5">
        <Avatar nome={nome || "?"} url={foto.previa} tamanho={92} anel />
        <div className="space-y-1">
          <input id="foto-perfil" type="file" accept="image/*" disabled={subindo} onChange={(e) => { void trocar(e.target.files?.[0]); e.target.value = ""; }} className="peer sr-only" />
          <label htmlFor="foto-perfil" className="inline-block cursor-pointer py-2 font-titulo text-ouro underline-offset-4 peer-focus-visible:outline hover:underline">{subindo ? "Preparando…" : foto.previa ? "Trocar a foto" : "Pôr uma foto"}</label>
          {foto.previa && <button type="button" onClick={() => setFoto({ valor: "remover", previa: null })} className="block py-1 text-sm text-cinza hover:text-brasa">Tirar a foto</button>}
          <Erro>{erroFoto}</Erro>
        </div>
      </div>

      <div>
        <Rotulo htmlFor="nome">Nome</Rotulo>
        <Entrada id="nome" name="nome" required maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="nickname" />
        <Ajuda>É assim que você aparece no Fórum e nas mensagens.</Ajuda>
      </div>

      <div>
        <Rotulo htmlFor="bio">Sobre você</Rotulo>
        <AreaTexto id="bio" name="bio" maxLength={MAX_BIO} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Taróloga e mestra de Reiki. O que te trouxe até aqui?" className="min-h-24! rounded-lg" />
        <Ajuda>{texto.length} de {MAX_BIO} letras</Ajuda>
      </div>

      <EditarLinks iniciais={links} />

      <fieldset>
        <legend className="mb-1.5 font-leitura text-lg text-pergaminho/95">O que você ama estudar</legend>
        <p className="mb-3 text-sm text-cinza" aria-live="polite">{meus.length === 0 ? `Escolha até ${MAX_INTERESSES}. É por eles que a tribo te encontra.` : cheio ? `Você escolheu ${MAX_INTERESSES}, o máximo.` : `${meus.length} de ${MAX_INTERESSES}`}</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(INTERESSES).map(([id, rotulo]) => {
            const tem = meus.includes(id);
            return (
              <label key={id} className="ficha" data-ativa={tem} data-apagada={cheio && !tem}>
                <input type="checkbox" name="interesses" value={id} checked={tem} disabled={cheio && !tem} onChange={() => setMeus((m) => (tem ? m.filter((x) => x !== id) : [...m, id]))} className="sr-only" />
                {rotulo}
              </label>
            );
          })}
        </div>
      </fieldset>

      <Erro>{estado.erro}</Erro>
      <Botao type="submit" disabled={salvando || subindo || !nome.trim()} className="w-full sm:w-auto">{salvando ? "Salvando…" : "Salvar perfil"}</Botao>
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { criarPost, type EstadoPost } from "@/lib/forum/acoes";
import { TIPOS_POST, type Autor, type TipoPost } from "@/lib/forum/tipos";
import { Avatar } from "./Avatar";
import { IconeFoto, IconeMais } from "./Icones";
import { MAX_FOTOS, useFotos } from "./useFotos";

const TIPOS: TipoPost[] = ["momento", "sonho", "relato3h", "avistamento", "reflexao"];
const LIMITE = 8000;

/** Publicar no Fórum: a foto primeiro, a legenda depois. Também vale só escrever. */
export function Publicar({ eu, inicial }: { eu: Autor; inicial?: { tipo?: string; texto?: string } }) {
  const [estado, agir, enviando] = useActionState<EstadoPost, FormData>(criarPost, {});
  const [tipo, setTipo] = useState<TipoPost>(TIPOS.find((t) => t === inicial?.tipo) ?? "momento");
  const [texto, setTexto] = useState(inicial?.texto ?? "");
  const [quando, setQuando] = useState("");
  const [arrastando, setArrastando] = useState(false);
  const { fotos, subindo, erro, entrada, anexar, remover } = useFotos(eu.id);
  const vazia = !texto.trim() && fotos.length === 0;
  // datetime-local não tem fuso: converte no aparelho, senão o servidor (UTC) erra em três horas.
  const data = quando ? new Date(quando) : null;
  const iso = data && !Number.isNaN(data.getTime()) ? data.toISOString() : "";

  return (
    <form action={agir} className="mx-auto max-w-[34rem]">
      <input type="hidden" name="espaco" value="forum" />
      <input type="hidden" name="ocorrido_em" value={iso} />
      {fotos.map((f) => (
        <span key={f.path}>
          <input type="hidden" name="fotos" value={f.path} />
          <input type="hidden" name="proporcoes" value={f.proporcao ?? ""} />
        </span>
      ))}

      <div
        onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => { e.preventDefault(); setArrastando(false); void anexar(e.dataTransfer.files); }}
      >
        <input ref={entrada} id="fotos-novas" type="file" accept="image/*" multiple disabled={subindo || fotos.length >= MAX_FOTOS} onChange={(e) => void anexar(e.target.files)} className="peer sr-only" />
        {fotos.length === 0 ? (
          <label htmlFor="fotos-novas" className={`publicar-foto ${arrastando ? "border-ouro!" : ""}`}>
            <span className="text-ouro [&_svg]:h-10 [&_svg]:w-10"><IconeFoto /></span>
            <span className="font-titulo text-lg text-pergaminho">{subindo ? "Preparando a foto…" : "Escolher fotos"}</span>
            <span className="text-sm text-balance text-cinza">Até {MAX_FOTOS}. O lugar onde foram tiradas é apagado antes de subir.</span>
          </label>
        ) : (
          <ul className="grid grid-cols-2 gap-2">
            {fotos.map((f, i) => (
              <li key={f.path} className={`relative overflow-hidden rounded-xl ${i === 0 ? "col-span-2" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.previa} alt={`Foto ${i + 1}`} className={`w-full object-cover ${i === 0 ? "max-h-[28rem]" : "aspect-square"}`} />
                <button type="button" onClick={() => void remover(f.path)} aria-label={`Tirar a foto ${i + 1}`} className="absolute top-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-xl text-white">×</button>
              </li>
            ))}
            {fotos.length < MAX_FOTOS && (
              <li className={fotos.length === 1 ? "col-span-2" : ""}>
                <label htmlFor="fotos-novas" className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-bronze/60 text-ouro hover:border-ouro ${fotos.length === 1 ? "h-14" : "aspect-square"}`}>
                  <IconeMais /> {subindo ? "Preparando…" : "Mais fotos"}
                </label>
              </li>
            )}
          </ul>
        )}
      </div>
      <Erro>{erro}</Erro>

      <div className="mt-5 flex gap-3">
        <Avatar nome={eu.nome_exibicao} url={eu.avatar_url} tamanho={38} />
        <div className="min-w-0 flex-1">
          <label htmlFor="texto" className="sr-only">Legenda</label>
          <textarea id="texto" name="texto" value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} placeholder={fotos.length ? "Escreva uma legenda…" : "Ou só escreva: o que você viveu hoje?"} className="campo-cresce-longo w-full bg-transparent py-1.5 font-leitura text-[1.25rem] leading-snug text-pergaminho focus:outline-none" />
          {texto.length > LIMITE * 0.9 && <p className={`text-xs ${texto.length > LIMITE ? "text-brasa" : "text-cinza"}`}>{texto.length} de {LIMITE} letras</p>}
        </div>
      </div>

      <fieldset className="mt-5 border-t border-bronze/25 pt-4">
        <legend className="sr-only">Sobre o que é</legend>
        <div className="flex flex-wrap gap-2">
          {TIPOS.map((t) => (
            <label key={t} className="ficha" data-ativa={tipo === t}>
              <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="sr-only" />
              {TIPOS_POST[t]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <Rotulo htmlFor="local_texto">Lugar (opcional)</Rotulo>
          <Entrada id="local_texto" name="local_texto" maxLength={120} defaultValue={estado.valores?.local_texto} placeholder="Baturité, CE" />
        </div>
        {tipo !== "momento" && (
          <div>
            <Rotulo htmlFor="quando">Quando aconteceu (opcional)</Rotulo>
            <Entrada id="quando" type="datetime-local" value={quando} onChange={(e) => setQuando(e.target.value)} />
          </div>
        )}
      </div>

      <Erro>{estado.erro}</Erro>
      <Botao type="submit" disabled={enviando || subindo || vazia || texto.length > LIMITE} className="mt-7 w-full">{enviando ? "Publicando…" : "Publicar"}</Botao>
    </form>
  );
}

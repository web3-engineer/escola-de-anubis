"use client";

import { useActionState, useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { criarPost, type EstadoPost } from "@/lib/forum/acoes";
import { TIPOS_POST, type Autor, type TipoPost } from "@/lib/forum/tipos";
import { Avatar } from "./Avatar";
import { SeletorTemas } from "./SeletorTemas";
import { Anexos } from "./Anexos";
import { useAnexos } from "./useAnexos";

const TIPOS: TipoPost[] = ["momento", "sonho", "relato3h", "avistamento", "reflexao"];
const DA_VOZ: TipoPost[] = ["momento", "pergunta", "reflexao"];
const LIMITE = 8000;

/** Publicar no Fórum: a foto, o vídeo ou o áudio primeiro, a legenda depois. Também vale só escrever. */
export function Publicar({ eu, voz, inicial }: { eu: Autor; /** No painel: a voz da casa que fala. Nefertite não tem quem entre com ela: os arquivos sobem na pasta do ADM. */ voz?: { nome: "Anúbis" } | { nome: "Nefertite"; ela: Autor }; inicial?: { tipo?: string; texto?: string } }) {
  const [estado, agir, enviando] = useActionState<EstadoPost, FormData>(criarPost, {});
  const tipos = voz ? DA_VOZ : TIPOS;
  const quem = voz?.nome === "Nefertite" ? voz.ela : eu;
  const [tipo, setTipo] = useState<TipoPost>(tipos.find((t) => t === inicial?.tipo) ?? "momento");
  const [texto, setTexto] = useState(inicial?.texto ?? "");
  const [quando, setQuando] = useState("");
  const anexos = useAnexos(eu.id);
  const vazia = !texto.trim() && anexos.anexos.length === 0;
  // datetime-local não tem fuso: converte no aparelho, senão o servidor (UTC) erra em três horas.
  const data = quando ? new Date(quando) : null;
  const iso = data && !Number.isNaN(data.getTime()) ? data.toISOString() : "";

  return (
    <form action={agir} className="mx-auto max-w-[34rem]">
      <input type="hidden" name="espaco" value="forum" />
      {voz?.nome === "Nefertite" && <input type="hidden" name="como" value="nefertite" />}
      <input type="hidden" name="ocorrido_em" value={iso} />
      <Anexos a={anexos} nome={quem.nome_exibicao} />

      <div className="mt-5 flex gap-3">
        <Avatar nome={quem.nome_exibicao} url={quem.avatar_url} tamanho={38} />
        <div className="min-w-0 flex-1">
          <label htmlFor="texto" className="sr-only">Legenda</label>
          <textarea id="texto" name="texto" value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} placeholder={tipo === "pergunta" ? `O que ${voz?.nome} pergunta à tribo?` : !anexos.vazio ? "Escreva uma legenda…" : voz ? `Ou só escreva a palavra de ${voz.nome}.` : "Ou só escreva: o que você viveu hoje?"} className="campo-cresce-longo w-full bg-transparent py-1.5 font-leitura text-[1.25rem] leading-snug text-pergaminho focus:outline-none" />
          {texto.length > LIMITE * 0.9 && <p className={`text-xs ${texto.length > LIMITE ? "text-brasa" : "text-cinza"}`}>{texto.length} de {LIMITE} letras</p>}
        </div>
      </div>

      <fieldset className="mt-5 border-t border-bronze/25 pt-4">
        <legend className="sr-only">Sobre o que é</legend>
        <div className="flex flex-wrap gap-2">
          {tipos.map((t) => (
            <label key={t} className="ficha" data-ativa={tipo === t}>
              <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="sr-only" />
              {voz && t === "momento" ? "Palavra" : TIPOS_POST[t]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 border-t border-bronze/25 pt-4"><SeletorTemas /></div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div className={voz ? "hidden" : ""}>
          <Rotulo htmlFor="local_texto">Lugar (opcional)</Rotulo>
          <Entrada id="local_texto" name="local_texto" maxLength={120} defaultValue={estado.valores?.local_texto} placeholder="Baturité, CE" />
        </div>
        {!voz && tipo !== "momento" && (
          <div>
            <Rotulo htmlFor="quando">Quando aconteceu (opcional)</Rotulo>
            <Entrada id="quando" type="datetime-local" value={quando} onChange={(e) => setQuando(e.target.value)} />
          </div>
        )}
      </div>

      <Erro>{estado.erro}</Erro>
      <Botao type="submit" disabled={enviando || anexos.ocupado || anexos.comFalha || vazia || (tipo === "pergunta" && !texto.trim()) || texto.length > LIMITE} className="mt-7 w-full">{enviando ? "Publicando…" : anexos.ocupado ? "Esperando os arquivos…" : "Publicar"}</Botao>
      {anexos.comFalha && <p className="mt-2 text-center text-sm text-cinza">Tire o que não subiu para publicar.</p>}
    </form>
  );
}

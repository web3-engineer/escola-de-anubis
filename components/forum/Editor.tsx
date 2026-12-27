"use client";

import { useActionState, useState } from "react";
import { criarPost, type EstadoPost } from "@/lib/forum/acoes";
import { TIPOS_POST, type Espaco, type TipoPost } from "@/lib/forum/tipos";
import { Botao } from "@/components/ui/Botao";
import { AreaTexto, Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import { Anexos } from "./Anexos";
import { SeletorTemas } from "./SeletorTemas";
import { useAnexos } from "./useAnexos";

const PERGUNTAS_CADERNO: [string, string][] = [
  ["contexto", "Contexto: o que você estava estudando e por quê"],
  ["intencao", "Intenção"],
  ["setSetting", "Set e setting: estado interno e ambiente"],
  ["sentiu", "O que você observou e sentiu"],
  ["deuErrado", "O que deu errado ou te surpreendeu"],
  ["integrou", "O que você integrou depois"],
  ["referencias", "Referências (autor, obra, ano)"],
];

const LIMITE_POST = 8000;

export function Editor({ userId, espaco = "forum", tipos, inicial }: { userId: string; espaco?: Espaco; tipos: TipoPost[]; inicial?: { tipo?: string; texto?: string } }) {
  const [estado, agir, enviando] = useActionState<EstadoPost, FormData>(criarPost, {});
  const [tipo, setTipo] = useState<TipoPost>((tipos.includes(inicial?.tipo as TipoPost) ? inicial?.tipo : tipos[0]) as TipoPost);
  const anexos = useAnexos(userId);
  // datetime-local não tem fuso: converte no aparelho para ISO com fuso, senão o servidor (UTC) erra em 3 horas.
  const [ocorridoIso, setOcorridoIso] = useState(estado.valores?.ocorrido_em ?? "");
  const v = estado.valores ?? {};
  const [tamanho, setTamanho] = useState((v.texto ?? inicial?.texto ?? "").length);

  return (
    <Painel>
      <form action={agir} className="space-y-6">
        <input type="hidden" name="espaco" value={espaco} />

        {tipos.length > 1 && (
          <fieldset>
            <legend className="mb-2 font-leitura text-lg text-pergaminho/95">Tipo</legend>
            <div className="flex flex-wrap gap-2">
              {tipos.map((t) => (
                <label key={t} className={`cursor-pointer border px-3 py-1.5 text-sm ${tipo === t ? "border-ouro bg-sangue/40 text-ouro" : "border-bronze/40 text-pergaminho/95"}`}>
                  <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="sr-only" />
                  {TIPOS_POST[t]}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {tipos.length === 1 && <input type="hidden" name="tipo" value={tipo} />}

        {tipo === "caderno" ? (
          PERGUNTAS_CADERNO.map(([k, rotulo]) => (
            <div key={k}>
              <Rotulo htmlFor={`c-${k}`}>{rotulo}</Rotulo>
              <AreaTexto id={`c-${k}`} name={`caderno_${k}`} maxLength={4000} defaultValue={v[`caderno_${k}`]} className="min-h-24" />
            </div>
          ))
        ) : (
          <div>
            <Rotulo htmlFor="texto">O que aconteceu</Rotulo>
            {(inicial?.texto?.length ?? 0) > LIMITE_POST && (
              <p className="mb-2 border-l-2 border-brasa/70 pl-3 text-sm text-pergaminho/95">O Fórum aceita até 8000 caracteres — corte antes de publicar.</p>
            )}
            <AreaTexto
              id="texto"
              name="texto"
              required
              maxLength={LIMITE_POST}
              defaultValue={v.texto ?? inicial?.texto}
              onChange={(e) => setTamanho(e.target.value.length)}
              placeholder="Conte do jeito que veio."
            />
            <p className={`mt-1 text-xs ${tamanho > LIMITE_POST ? "text-brasa" : "text-cinza"}`}>{tamanho}/{LIMITE_POST}</p>
          </div>
        )}

        <SeletorTemas />

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Rotulo htmlFor="ocorrido_em">Quando aconteceu (opcional)</Rotulo>
            <Entrada
              id="ocorrido_em"
              type="datetime-local"
              onChange={(e) => {
                const d = new Date(e.target.value);
                setOcorridoIso(e.target.value && !Number.isNaN(d.getTime()) ? d.toISOString() : "");
              }}
            />
            <input type="hidden" name="ocorrido_em" value={ocorridoIso} />
          </div>
          <div>
            <Rotulo htmlFor="local_texto">Onde (opcional)</Rotulo>
            <Entrada id="local_texto" name="local_texto" maxLength={120} defaultValue={v.local_texto} placeholder="Baturité, CE" />
          </div>
        </div>

        <Anexos a={anexos} nome="você" />

        <Erro>{estado.erro}</Erro>
        <div className="text-right">
          <Botao type="submit" disabled={enviando || anexos.ocupado || anexos.comFalha}>{enviando ? "Publicando…" : anexos.ocupado ? "Esperando os arquivos…" : "Publicar"}</Botao>
        </div>
      </form>
    </Painel>
  );
}
